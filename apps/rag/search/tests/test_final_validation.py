"""Regression coverage for the final, full-generation-context permission gate."""
import unittest
from unittest.mock import Mock

from contracts import AuthContext, Evidence, GeneratedAnswer, InputVerdict, SearchPlan
from evidence_selection import body_hash
from generation import DraftResult, create_draft
from output_guardrail import OutputGuardrail, OutputPolicy
from planner import PlannedSearchResult
from retrieval import RetrievalResult
from service import OmokiService


class FinalValidationTests(unittest.TestCase):
    def setUp(self):
        self.auth = AuthContext(request_id="final-test", user_id="alice", workspace_id="studio-a")
        self.a = Evidence(document_id="a", document_version=1, chunk_id="a:v1:0", title="A",
                          content="개선 목표", source_hash=body_hash("개선 목표"))
        self.b = self.a.model_copy(update={"document_id":"b", "chunk_id":"b:v1:0", "title":"B"})
        self.evidence = [self.a, self.b]
        self.states = {e.document_id:{"allowed":True,"version":1,"content_hash":e.source_hash} for e in self.evidence}
        self.checks = Mock(side_effect=lambda auth,ids:{uid:dict(self.states[uid]) for uid in ids})
        self.single = Mock(side_effect=AssertionError("No individual checks"))
        self.record = Mock()
        self.generator = Mock()
        self.generator.generate.return_value = GeneratedAnswer(text="개선이 목표예요.", cited_chunk_ids=[self.a.chunk_id])
        self.guard = OutputGuardrail(OutputPolicy(version="test",mask_rrn=True,mask_cards=True,
                                                 mask_labeled_accounts=True,max_output_chars=12000))

    def draft(self):
        return create_draft(self.auth,"목표",PlannedSearchResult(status="ready",evidence=self.evidence,message="found"),
                            self.generator,self.single,self.record,recheck_many=self.checks)

    def finish(self,draft):
        return self.guard.finalize(self.auth,draft,self.evidence,self.single,self.record,recheck_many=self.checks)

    def test_generation_skips_b1_and_final_checks_all_even_uncited(self):
        draft=self.draft()
        self.assertEqual(self.checks.call_count,0)
        self.assertEqual(self.finish(draft).status,"answered")
        self.assertEqual(self.checks.call_count,1)
        self.assertTrue(all(call.args[1]==["a","b"] for call in self.checks.call_args_list))
        self.single.assert_not_called()

    def test_uncited_revocation_version_and_hash_changes_block_final(self):
        for state in ({"allowed":False,"version":None,"content_hash":None},
                      {**self.states["b"],"version":2},
                      {**self.states["b"],"content_hash":body_hash("새 본문")}):
            with self.subTest(state=state):
                self.setUp()
                draft=self.draft()
                self.states["b"]=state
                answer=self.finish(draft)
                self.assertEqual(answer.status,"blocked")
                self.assertEqual(answer.sources,[])
                self.assertNotIn("개선이 목표",answer.text)

    def test_output_sanitization_happens_before_fresh_final_check(self):
        draft=self.draft()
        sanitize=self.guard.sanitize
        def changed_during_output(text):
            if text==draft.answer.text:
                self.states["b"]={"allowed":False,"version":None,"content_hash":None}
            return sanitize(text)
        self.guard.sanitize=changed_during_output
        self.assertEqual(self.finish(draft).status,"blocked")

    def test_final_missing_extra_malformed_or_failed_batch_exposes_no_sources(self):
        for failure in ({"a":self.states["a"]},
                        {**self.states,"extra":self.states["a"]},
                        {**self.states,"b":{**self.states["b"],"allowed":"true"}},
                        RuntimeError("private backend error")):
            with self.subTest(failure=failure):
                self.setUp()
                draft=self.draft()
                self.checks.side_effect=failure if isinstance(failure,Exception) else None
                self.checks.return_value=failure
                answer=self.finish(draft)
                self.assertEqual(answer.status,"blocked")
                self.assertEqual(answer.sources,[])
                self.assertNotIn("private backend",answer.text)

    def test_snapshot_is_independent_of_generator_mutation(self):
        def generate(question,evidence):
            evidence[1].content="임의 변경"
            evidence[1].source_hash=body_hash("임의 변경")
            return GeneratedAnswer(text="개선이 목표예요.",cited_chunk_ids=[self.a.chunk_id])
        self.generator.generate.side_effect=generate
        draft=self.draft()
        self.assertEqual(draft.generation_evidence[1].source_hash,self.b.source_hash)
        self.assertEqual(self.finish(draft).status,"answered")

    def test_missing_generation_snapshot_cannot_return_answer(self):
        draft=DraftResult(status="draft",answer=self.generator.generate.return_value,sources=[self.a],message="test")
        self.assertEqual(self.finish(draft).status,"blocked")

    def test_output_failure_skips_final_database_check(self):
        self.generator.generate.return_value=GeneratedAnswer(text="🐦",cited_chunk_ids=[self.a.chunk_id])
        draft=self.draft()
        self.assertEqual(self.finish(draft).status,"blocked")
        self.assertEqual(self.checks.call_count,0)

    def test_body_entry_retains_only_a_explicit_authentication(self):
        authorize=Mock(return_value=True)
        def retrieve(auth,plan):
            return RetrievalResult(status="no_evidence")
        app=OmokiService(Mock(check=Mock(return_value=InputVerdict(status="normal",reason_code="ALLOWED"))),
                         Mock(plan=Mock(return_value=SearchPlan(classification="work_related",query="목표"))),
                         Mock(),lambda tokens:self.guard,authorize,retrieve,self.single,self.record,Mock())
        self.assertEqual(app.query(self.auth,"목표").status,"no_evidence")
        self.assertEqual(authorize.call_count,1)
        authorize.reset_mock(side_effect=True)
        authorize.side_effect=[False]
        self.assertEqual(app.query(self.auth,"목표").status,"unauthorized")
        self.assertEqual(authorize.call_count,1)


if __name__=="__main__":unittest.main()
