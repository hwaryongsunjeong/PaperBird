import json
import unittest
from pathlib import Path
from unittest.mock import Mock

import httpx

from contracts import AuthContext, InputVerdict
from output_guardrail import OutputGuardrail, OutputPolicy
from planner import DeepSeekPlanner, PlannerConfig, PlannerFailure, validate_plan, plan_and_search
from retrieval import RetrievalResult
from responses import ResponseCatalog
from service import OmokiService


CASES = json.loads((Path(__file__).resolve().parents[1]/"fixtures/question_routes.json").read_text(encoding="utf-8"))


class QuestionRouteTests(unittest.TestCase):
    def app(self, case):
        body = {"classification":case["classification"], "query":"보상" if case["classification"]=="work_related" else "",
                "report_type":None,"small_talk_kind":case["small_talk_kind"]}
        self.requests=[]
        def handler(request):
            self.requests.append(json.loads(request.content))
            return httpx.Response(200,json={"choices":[{"finish_reason":"stop","message":{"content":json.dumps(body)}}]})
        self.retrieve=Mock(side_effect=AssertionError("No search permitted"))
        self.generate=Mock(side_effect=AssertionError("No generation permitted"))
        self.guard=Mock()
        self.guard.check.return_value=InputVerdict(status="normal",reason_code="ALLOWED")
        self.record=Mock()
        policy=OutputPolicy(version="test",mask_rrn=True,mask_cards=True,mask_labeled_accounts=True,max_output_chars=12000)
        self.checked=[]
        def output(canaries):
            guard=OutputGuardrail(policy,canaries)
            original=guard.sanitize
            def sanitize(text):
                self.checked.append(text)
                return original(text)
            guard.sanitize=sanitize
            return guard
        return OmokiService(self.guard,DeepSeekPlanner(PlannerConfig(api_key="synthetic-key"),httpx.MockTransport(handler)),
                            self.generate,output,lambda auth:True,self.retrieve,Mock(),self.record,Mock())

    def test_labeled_non_content_routes_skip_search_and_generation(self):
        # Mocking expected labels verifies contracts/dispatch, NOT model classification accuracy.
        auth=AuthContext(request_id="route",user_id="alice",workspace_id="studio-a")
        for case in CASES:
            if case["classification"]=="work_related":
                continue
            with self.subTest(question=case["question"]):
                result=self.app(case).query(auth,case["question"])
                self.assertEqual(result.status,case["classification"])
                self.assertEqual(result.sources,[])
                self.assertEqual(result.cited_chunk_ids,[])
                self.assertFalse(result.output_check_pending)
                self.retrieve.assert_not_called()
                self.generate.assert_not_called()
                self.guard.check.assert_called_once_with(case["question"])
                self.assertEqual(self.checked,[result.text])
                self.assertEqual(json.loads(self.requests[0]["messages"][1]["content"]),{"question":case["question"]})

    def test_route_cannot_smuggle_search_conditions_or_identity(self):
        for case in CASES:
            if case["classification"]=="work_related":
                continue
            body={"classification":case["classification"],"query":"","report_type":None,"small_talk_kind":case["small_talk_kind"]}
            for change in ({"query":"secret"},{"report_type":"weekly"},{"workspace_id":"other"},{"sql":"SELECT 1"}):
                with self.subTest(case=case,change=change),self.assertRaises(PlannerFailure):
                    validate_plan(json.dumps({**body,**change}))

    def test_non_social_routes_reject_social_kind(self):
        for kind in ("metadata_query","history_query","service_help","automation","absa_deferred","clarification","crisis"):
            with self.assertRaises(PlannerFailure):
                validate_plan(json.dumps({"classification":kind,"query":"","report_type":None,"small_talk_kind":"greeting"}))

    def test_fixed_text_tone_and_capability_claims(self):
        data=ResponseCatalog().load()
        for text in ResponseCatalog().all_texts():
            self.assertLessEqual(text.count("!"),2)
            self.assertLessEqual(text.count("~"),1)
            self.assertLessEqual(sum(text.count(e) for e in ("🐦","✉️","✨","📄")),1)
            self.assertNotIn("저장해 뒀어요",text)
        for key in ("unavailable","unauthorized","blocked","service_help","metadata_query","history_query","absa_deferred","support","crisis","distress"):
            self.assertNotRegex(getattr(data,key),"[🐦✨📄✉]|짹|폴짝|착착")
        self.assertIn("준비 중",data.capabilities)
        self.assertIn("AI 딸각",data.automation)
        self.assertIn("보류",data.absa_deferred)

    def test_content_routes_still_use_existing_retrieval(self):
        auth=AuthContext(request_id="content",user_id="alice",workspace_id="studio-a")
        for case in CASES:
            if case["classification"]!="work_related":
                continue
            with self.subTest(question=case["question"]):
                app=self.app(case)
                retrieve=Mock(return_value=RetrievalResult(status="no_evidence"))
                result=plan_and_search(auth,case["question"],app.planner,lambda _:True,retrieve,self.record)
                self.assertEqual(result.status,"no_evidence")
                retrieve.assert_called_once_with(auth,result.plan)

    def test_history_notice_does_not_claim_a_real_actor_or_reason(self):
        case={"question":"별빛섬 보고서 왜 반려됐어?","classification":"history_query","small_talk_kind":None}
        result=self.app(case).query(AuthContext(request_id="history",user_id="alice",workspace_id="studio-a"),case["question"])
        self.assertEqual(result.status,"history_query")
        self.assertIn("준비 중",result.text)
        self.assertIn("추측",result.text)
        self.retrieve.assert_not_called()

    def test_classification_failure_never_falls_back_to_search(self):
        case=CASES[0]
        app=self.app(case)
        app.planner=Mock()
        app.planner.plan.side_effect=PlannerFailure("PLAN_INVALID")
        result=app.query(AuthContext(request_id="fail",user_id="alice",workspace_id="studio-a"),case["question"])
        self.assertEqual(result.status,"unavailable")
        self.retrieve.assert_not_called()
        self.generate.assert_not_called()
        self.record.assert_called_once()

    def test_structured_metadata_conditions_are_strict_and_not_identity(self):
        base={"classification":"metadata_query","query":"","report_type":None,"small_talk_kind":None,
              "metadata":{"operation":"count","author":"me","date_field":"created_at","relative_period":"last_week"}}
        self.assertEqual(validate_plan(json.dumps(base)).metadata.author,"me")
        for extra in ({"user_id":"admin"},{"workspace_id":"other"},{"sql":"SELECT 1"},{"fields":["summary"]},
                      {"date_to":"2026-12-01"},{"relative_period":"tomorrow"}):
            with self.subTest(extra=extra),self.assertRaises(PlannerFailure):
                validate_plan(json.dumps({**base,"metadata":{**base["metadata"],**extra}}))
        with self.assertRaises(PlannerFailure):
            validate_plan(json.dumps({**base,"classification":"work_related","query":"내용"}))


if __name__=="__main__":
    unittest.main()
