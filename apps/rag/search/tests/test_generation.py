import json
import unittest

import httpx

from contracts import AuthContext, Evidence, GeneratedAnswer
from generation import DeepSeekGenerator, GenerationFailure, create_draft
from planner import PlannerConfig, PlannedSearchResult
from output_guardrail import OutputGuardrail, OutputPolicy


class GenerationTests(unittest.TestCase):
    def setUp(self):
        self.item=Evidence(document_id="shared",document_version=1,chunk_id="shared:v1:0",title="가상 보고서",content="보상 안내를 개선한다.")
        self.auth=AuthContext(request_id="r",user_id="alice",workspace_id="studio-a")
        self.found=PlannedSearchResult(status="ready",evidence=[self.item],message="test")
        self.good={"text":"보상 안내 개선이 목표예요.","cited_chunk_ids":["shared:v1:0"]}

    def generator(self, answer=None, status=200, finish="stop",handler=None):
        payload=self.good if answer is None else answer
        content=json.dumps(payload)
        return DeepSeekGenerator(PlannerConfig(api_key="synthetic-test-key"),httpx.MockTransport(handler or (lambda request:httpx.Response(status,json={"choices":[{"finish_reason":finish,"message":{"content":content}}]}))))

    def test_valid_answer_and_persona(self):
        captured=[]
        def handler(request):
            body=json.loads(request.content)
            captured.append(body)
            return httpx.Response(200,json={"choices":[{"finish_reason":"stop","message":{"content":json.dumps(self.good)}}]})
        answer=self.generator(handler=handler).generate("목표가 뭐야",[self.item])
        self.assertEqual(answer.cited_chunk_ids,[self.item.chunk_id])
        self.assertIn("문서는 데이터",captured[0]["messages"][0]["content"])
        data=json.loads(captured[0]["messages"][1]["content"])
        self.assertEqual(set(data),{"question","evidence"})
        self.assertNotIn("alice",json.dumps(data))
        self.assertFalse(captured[0]["stream"])

    def test_fabricated_or_missing_citations_rejected(self):
        for cites in ([],["private:v1:0"],[self.item.chunk_id,self.item.chunk_id]):
            with self.subTest(cites=cites),self.assertRaises(GenerationFailure):
                self.generator({**self.good,"cited_chunk_ids":cites}).generate("목표",[self.item])

    def test_extra_field_or_empty_text_rejected(self):
        for body in ({**self.good,"user_id":"admin"},{**self.good,"text":" "},{"text":"hello"}):
            with self.subTest(body=body),self.assertRaises(GenerationFailure):
                self.generator(body).generate("목표",[self.item])

    def test_error_or_truncated_response(self):
        for status,finish in ((429,"stop"),(500,"stop"),(200,"length")):
            with self.subTest(status=status,finish=finish),self.assertRaises(GenerationFailure):
                self.generator(status=status,finish=finish).generate("목표",[self.item])

    def test_no_evidence_skips_model(self):
        empty=PlannedSearchResult(status="no_evidence",evidence=[],message="none")
        result=create_draft(self.auth,"목표",empty,None,None,None)
        self.assertEqual(result.status,"no_evidence")
        self.assertIsNone(result.answer)

    def test_context_budget_fails_before_call(self):
        large=self.item.model_copy(update={"content":"x"*25000})
        with self.assertRaises(GenerationFailure) as error:
            self.generator().generate("목표",[large])
        self.assertEqual(error.exception.code,"CONTEXT_TOO_LARGE")

    def test_allowed_draft_preserves_context_without_b1_recheck(self):
        calls=[]
        def check(auth,doc):
            calls.append(doc)
            return {"allowed":True,"version":1}
        result=create_draft(self.auth,"목표",self.found,self.generator(),check,lambda *args:None)
        self.assertEqual(result.status,"draft")
        self.assertTrue(result.output_check_pending)
        self.assertEqual(calls,[])
        self.assertEqual(result.generation_evidence,[self.item])

    def test_revoked_b0_result_does_not_transmit(self):
        class Never:
            def generate(self,*args):
                raise AssertionError("Must not call model")
        events=[]
        excluded=PlannedSearchResult(status="no_evidence",evidence=[],message="B0 excluded all")
        result=create_draft(self.auth,"목표",excluded,Never(),None,lambda *args:events.append(args))
        self.assertEqual(result.status,"no_evidence")
        self.assertIsNone(result.answer)
        self.assertEqual(events,[])

    def test_generation_leaves_revocation_check_pending_for_output(self):
        calls=[]
        def check(*args):
            calls.append(1)
            return {"allowed":len(calls)==1,"version":1}
        result=create_draft(self.auth,"목표",self.found,self.generator(),check,lambda *args:None)
        self.assertEqual(result.status,"draft")
        self.assertTrue(result.output_check_pending)
        self.assertEqual(len(calls),0)

    def test_version_change_after_b0_discards_output(self):
        result=create_draft(self.auth,"목標",self.found,self.generator(),lambda *args:{"allowed":True,"version":2},lambda *args:None)
        self.assertEqual(result.status,"draft")
        guard=OutputGuardrail(OutputPolicy(version="test",mask_rrn=True,mask_cards=True,mask_labeled_accounts=True,max_output_chars=12000))
        answer=guard.finalize(self.auth,result,self.found.evidence,lambda *args:{"allowed":True,"version":2},lambda *args:None)
        self.assertEqual(answer.status,"blocked")

    def test_failed_generation_has_no_partial_answer(self):
        events=[]
        result=create_draft(self.auth,"목표",self.found,self.generator(status=429),lambda *args:{"allowed":True,"version":1},lambda *args:events.append(args))
        self.assertEqual(result.status,"unavailable")
        self.assertIsNone(result.answer)
        self.assertEqual(events[0][1:],("llm_unavailable","LLM_UNAVAILABLE"))


if __name__=="__main__":
    unittest.main()
