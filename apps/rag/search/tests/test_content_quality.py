import json
import unittest
from unittest.mock import Mock

import httpx

from contracts import AuthContext, ContentRequest, Evidence, SearchPlan
from content_backend import read_named_content
from document_policy import DocumentPolicy, load_policy_fixture
from evidence_selection import body_hash, check_complete_targets, select_topic_evidence, novel_numbers
from generation import DeepSeekGenerator, create_draft
from planner import PlannerConfig, PlannedSearchResult, PlannerFailure, validate_plan
from retrieval import chunk_text


class ContentQualityTests(unittest.TestCase):
    def setUp(self):
        fixture=load_policy_fixture()
        self.policy=DocumentPolicy(fixture.users,fixture.documents)
        self.auth=AuthContext(request_id="quality",user_id="alice",workspace_id="studio-a")

    def read(self,task="summary",titles=None,auth=None):
        return read_named_content(self.policy,auth or self.auth,ContentRequest(task=task,titles=titles or ["별빛섬 직원 주간 보고"]))

    def test_named_summary_uses_only_requested_document_and_complete_content(self):
        result=self.read()
        self.assertEqual(result.status,"ready")
        self.assertEqual({e.document_id for e in result.evidence},{"employee-submitted"})
        self.assertIn("안내 문구를 정비한다.","".join(e.content for e in result.evidence))
        self.assertTrue(all(e.source_hash==body_hash(self.policy.documents[e.document_id].content) for e in result.evidence))

    def test_two_named_documents_are_required_for_comparison(self):
        titles=["별빛섬 직원 주간 보고","두 팀 공동 보고"]
        result=self.read("compare",titles)
        self.assertEqual(result.status,"ready")
        self.assertEqual({e.document_id for e in result.evidence},{"employee-submitted","cross-team"})
        self.assertTrue(check_complete_targets(result.evidence,ContentRequest(task="compare",titles=titles)))
        self.assertEqual(self.read("compare",[titles[0],"없는 문서"]).status,"no_evidence")
        self.assertEqual(self.read("compare",[titles[0],"가상 작성자 전용 보고"]).status,"no_evidence")

    def test_missing_and_forbidden_target_have_same_public_status(self):
        self.assertEqual(self.read(titles=["가상 작성자 전용 보고"]).status,self.read(titles=["존재하지 않는 문서"]).status)
        admin=self.auth.model_copy(update={"user_id":"admin"})
        self.assertEqual(self.read(auth=admin).status,"no_evidence")

    def test_ambiguous_titles_are_not_resolved_arbitrarily(self):
        self.assertEqual(self.read(titles=["보고"]).status,"clarification")

    def test_large_summary_is_not_silently_truncated(self):
        self.policy.documents["employee-submitted"].content="긴 본문 "*1500
        result=self.read()
        self.assertEqual(result.status,"insufficient_evidence")
        self.assertEqual(result.evidence,[])

    def test_structure_chunking_preserves_all_characters_and_bounds(self):
        text="# 목표\n"+"보상 안내를 개선한다. "*30+"\n\n# 다음 계획\n배포 점검표를 공유한다."
        chunks=chunk_text(text,size=100,overlap=10)
        self.assertTrue(all(len(c)<=100 for c in chunks))
        restored=chunks[0]+"".join(c[10:] for c in chunks[1:])
        self.assertEqual(restored,text)
        self.assertTrue(any(c.endswith("\n") or c.endswith(". ") for c in chunks[:-1]))

    def test_relevance_gate_deduplication_and_context_cap(self):
        good=Evidence(document_id="a",document_version=1,chunk_id="a:0",title="보상 안내",content="보상 안내 개선")
        bad=Evidence(document_id="b",document_version=1,chunk_id="b:0",title="식당",content="점심 메뉴")
        self.assertEqual(select_topic_evidence([(bad,0.2)],"보상 안내"),[])
        self.assertEqual(select_topic_evidence([(good,0.5),(good,0.9),(bad,0.3)],"보상 안내"),[good])
        with self.assertRaises(ValueError):select_topic_evidence([(good,float("nan"))],"보상")

    def test_numeric_literals_need_support_not_just_valid_citations(self):
        result=self.read()
        self.assertEqual(novel_numbers("처리 건수는 14건이에요.",result.evidence),set())
        self.assertEqual(novel_numbers("처리 건수는 99건이에요.",result.evidence),{"99"})
        self.assertEqual(novel_numbers("1. 처리 건수는 14건이에요.",result.evidence),set())
        self.assertEqual(novel_numbers("문서 1개를 확인했어요.",result.evidence),set())
        self.assertEqual(novel_numbers("성장률은 1%예요.",result.evidence),{"1"})

    def test_content_schema_rejects_missing_duplicate_and_cross_route_targets(self):
        base={"classification":"work_related","query":"내용","report_type":None,"small_talk_kind":None,"metadata":None}
        good={"task":"compare","titles":["보고 A","보고 B"]}
        self.assertEqual(validate_plan(json.dumps({**base,"content":good})).content.task,"compare")
        for content in ({"task":"compare","titles":["A"]},{"task":"summary","titles":[]},
                        {"task":"compare","titles":["A","A"]},{"task":"answer","titles":["A"],"workspace_id":"other"}):
            with self.assertRaises(PlannerFailure):validate_plan(json.dumps({**base,"content":content}))
        with self.assertRaises(PlannerFailure):
            validate_plan(json.dumps({**base,"classification":"metadata_query","query":"","content":good}))

    def draft(self,answer,cites=None,sufficiency="supported"):
        titles=["별빛섬 직원 주간 보고","두 팀 공동 보고"]
        found=self.read("compare",titles)
        plan=SearchPlan(classification="work_related",query="진행 현황 비교",content=ContentRequest(task="compare",titles=titles))
        result=PlannedSearchResult(status="ready",plan=plan,evidence=found.evidence,message="test")
        def check(auth,did):
            doc=self.policy.documents[did]
            return {"allowed":True,"version":doc.version,"content_hash":body_hash(doc.content)}
        payload={"text":answer,"cited_chunk_ids":cites if cites is not None else [e.chunk_id for e in found.evidence],"sufficiency":sufficiency}
        generator=DeepSeekGenerator(PlannerConfig(api_key="synthetic-key"),httpx.MockTransport(lambda req:httpx.Response(200,
            json={"choices":[{"finish_reason":"stop","message":{"content":json.dumps(payload)}}]})))
        return create_draft(self.auth,"두 문서 비교",result,generator,check,Mock())

    def test_comparison_must_cite_both_documents(self):
        self.assertEqual(self.draft("첫 문서는 14건, 두 번째는 33건이에요.").status,"draft")
        self.assertEqual(self.draft("두 문서를 비교했어요.",["employee-submitted:v1:0"]).status,"insufficient_evidence")

    def test_model_insufficiency_discards_generated_text(self):
        result=self.draft("이 문구는 사용자에게 그대로 내보내면 안 됩니다.",[],"insufficient")
        self.assertEqual(result.status,"insufficient_evidence")
        self.assertIsNone(result.answer)
        self.assertEqual(result.sources,[])

    def test_same_version_body_change_after_b0_is_blocked_at_final(self):
        result=self.read()
        plan=SearchPlan(classification="work_related",query="요약",content=ContentRequest(task="summary",titles=["별빛섬 직원 주간 보고"]))
        found=PlannedSearchResult(status="ready",plan=plan,evidence=result.evidence,message="test")
        never=Mock()
        from contracts import GeneratedAnswer
        never.generate.return_value=GeneratedAnswer(text="요약이에요.",cited_chunk_ids=[result.evidence[0].chunk_id])
        outcome=create_draft(self.auth,"요약",found,never,lambda *args:{"allowed":True,"version":1,"content_hash":body_hash("변경된 본문")},Mock())
        self.assertEqual(outcome.status,"draft")
        never.generate.assert_called_once()
        from output_guardrail import OutputGuardrail, OutputPolicy
        guard=OutputGuardrail(OutputPolicy(version="test",mask_rrn=True,mask_cards=True,mask_labeled_accounts=True,max_output_chars=12000))
        answer=guard.finalize(self.auth,outcome,result.evidence,
            lambda *args:{"allowed":True,"version":1,"content_hash":body_hash("변경된 본문")},Mock())
        self.assertEqual(answer.status,"blocked")

    def test_same_version_change_during_generation_discards_summary(self):
        found=self.read()
        plan=SearchPlan(classification="work_related",query="요약",content=ContentRequest(task="summary",titles=["별빛섬 직원 주간 보고"]))
        result=PlannedSearchResult(status="ready",plan=plan,evidence=found.evidence,message="test")
        document=self.policy.documents["employee-submitted"]
        def generate(*args):
            document.content+="새로운 계획"
            from contracts import GeneratedAnswer
            return GeneratedAnswer(text="이전 내용을 요약했어요.",cited_chunk_ids=[found.evidence[0].chunk_id])
        generator=Mock();generator.generate.side_effect=generate
        outcome=create_draft(self.auth,"요약",result,generator,
            lambda *args:{"allowed":True,"version":document.version,"content_hash":body_hash(document.content)},Mock())
        self.assertEqual(outcome.status,"draft")
        from output_guardrail import OutputGuardrail, OutputPolicy
        guard=OutputGuardrail(OutputPolicy(version="test",mask_rrn=True,mask_cards=True,mask_labeled_accounts=True,max_output_chars=12000))
        answer=guard.finalize(self.auth,outcome,result.evidence,
            lambda *args:{"allowed":True,"version":document.version,"content_hash":body_hash(document.content)},Mock())
        self.assertEqual(answer.status,"blocked")
        self.assertEqual(answer.sources,[])


if __name__=="__main__":unittest.main()
