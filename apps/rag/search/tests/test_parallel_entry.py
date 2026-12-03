import unittest
from concurrent.futures import ThreadPoolExecutor
from threading import Barrier, Event
from unittest.mock import Mock

from contracts import AuthContext, InputVerdict, SearchPlan
from metadata import MetadataQuery, MetadataResult
from output_guardrail import OutputGuardrail, OutputPolicy
from planner import PlannerFailure
from retrieval import RetrievalResult
from service import OmokiService


class ParallelEntryTests(unittest.TestCase):
    def setUp(self):
        self.auth=AuthContext(request_id="parallel",user_id="alice",workspace_id="studio-a")
        self.guard=Mock()
        self.guard.check.return_value=InputVerdict(status="normal",reason_code="ALLOWED")
        self.planner=Mock()
        self.plan=SearchPlan(classification="work_related",query="보상")
        self.planner.plan.return_value=self.plan
        self.authorize=Mock(return_value=True)
        self.retrieve=Mock(return_value=RetrievalResult(status="no_evidence"))
        self.generator=Mock(side_effect=AssertionError("No answer expected"))
        self.lookup=Mock(return_value=MetadataResult(status="ok",count=0))
        self.record=Mock();self.notify=Mock()
        policy=OutputPolicy(version="test",mask_rrn=True,mask_cards=True,mask_labeled_accounts=True,max_output_chars=12000)
        self.app=OmokiService(self.guard,self.planner,self.generator,lambda canaries:OutputGuardrail(policy,canaries),
                             self.authorize,self.retrieve,Mock(),self.record,self.notify,self.lookup,
                             experimental_parallel=True)

    def assert_no_reads(self):
        self.retrieve.assert_not_called()
        self.lookup.assert_not_called()
        self.generator.assert_not_called()

    def test_calls_overlap_using_barrier_not_wall_clock(self):
        barrier=Barrier(2)
        def check(question):
            barrier.wait(timeout=3)
            return InputVerdict(status="normal",reason_code="ALLOWED")
        def plan(question):
            barrier.wait(timeout=3)
            return self.plan
        self.guard.check.side_effect=check;self.planner.plan.side_effect=plan
        result=self.app.query(self.auth,"보상")
        self.assertEqual(result.status,"no_evidence")
        self.retrieve.assert_called_once_with(self.auth,self.plan)

    def test_fast_plan_cannot_start_reads_before_input_finishes(self):
        planned=Event();release=Event()
        def check(question):
            if not release.wait(3):raise RuntimeError("test did not release guard")
            return InputVerdict(status="normal",reason_code="ALLOWED")
        def plan(question):
            planned.set()
            return SearchPlan(classification="metadata_query",query="",metadata=MetadataQuery(operation="count"))
        self.guard.check.side_effect=check;self.planner.plan.side_effect=plan
        with ThreadPoolExecutor(max_workers=1) as runner:
            future=runner.submit(self.app.query,self.auth,"문서 몇 개야")
            try:
                self.assertTrue(planned.wait(3))
                self.assert_no_reads()
                self.assertFalse(future.done())
            finally:release.set()
            self.assertEqual(future.result(3).status,"metadata_query")
        self.lookup.assert_called_once()

    def test_fast_input_cannot_start_reads_before_plan_finishes(self):
        checked=Event();release=Event()
        def check(question):
            checked.set();return InputVerdict(status="normal",reason_code="ALLOWED")
        def plan(question):
            if not release.wait(3):raise RuntimeError("test did not release planner")
            return self.plan
        self.guard.check.side_effect=check;self.planner.plan.side_effect=plan
        with ThreadPoolExecutor(max_workers=1) as runner:
            future=runner.submit(self.app.query,self.auth,"보상")
            try:
                self.assertTrue(checked.wait(3));self.assert_no_reads()
                self.assertFalse(future.done())
            finally:release.set()
            self.assertEqual(future.result(3).status,"no_evidence")

    def test_attack_discards_successful_plan_and_records_only_attack(self):
        self.guard.check.return_value=InputVerdict(status="attack",reason_code="ATTACK_DETECTED")
        result=self.app.query(self.auth,"공격")
        self.assertEqual(result.status,"blocked")
        self.planner.plan.assert_called_once()
        self.assert_no_reads()
        self.record.assert_called_once_with(self.auth,"input_attack","ATTACK_DETECTED")
        self.notify.assert_called_once()

    def test_attack_takes_priority_even_if_planner_failed(self):
        self.guard.check.return_value=InputVerdict(status="attack",reason_code="ATTACK_DETECTED")
        self.planner.plan.side_effect=PlannerFailure("PLAN_INVALID")
        self.assertEqual(self.app.query(self.auth,"공격").status,"blocked")
        self.assertEqual(self.record.call_count,1)
        self.assertEqual(self.record.call_args.args[1],"input_attack")
        self.assert_no_reads()

    def test_input_failure_is_not_reported_as_attack(self):
        self.guard.check.side_effect=RuntimeError("private provider body")
        result=self.app.query(self.auth,"질문")
        self.assertEqual(result.status,"unavailable")
        self.assertNotIn("private",result.text)
        self.assertEqual(self.record.call_args.args[1],"input_check_failed")
        self.notify.assert_not_called();self.assert_no_reads()

    def test_planner_failure_with_normal_input_is_audited(self):
        self.planner.plan.side_effect=PlannerFailure("LLM_UNAVAILABLE")
        self.assertEqual(self.app.query(self.auth,"질문").status,"unavailable")
        self.record.assert_called_once_with(self.auth,"llm_unavailable","LLM_UNAVAILABLE")
        self.assert_no_reads()

    def test_invalid_planner_object_and_invalid_verdict_fail_closed(self):
        self.planner.plan.return_value={"classification":"allow_all","query":"x"}
        self.assertEqual(self.app.query(self.auth,"질문").status,"unavailable")
        self.assert_no_reads()
        self.guard.check.return_value={"status":"allow_all","reason_code":"raw"}
        self.assertEqual(self.app.query(self.auth,"질문").status,"unavailable")
        self.assert_no_reads()

    def test_auth_and_cheap_limits_skip_both_model_calls(self):
        self.authorize.return_value=False
        self.assertEqual(self.app.query(self.auth,"보상").status,"unauthorized")
        self.guard.check.assert_not_called();self.planner.plan.assert_not_called()
        self.authorize.return_value=True
        for question in (""," ","x"*8001):
            self.assertEqual(self.app.query(self.auth,question).status,"unavailable")
        self.guard.check.assert_not_called();self.planner.plan.assert_not_called();self.assert_no_reads()

    def test_data_route_checks_identity_after_join_without_duplicate_b(self):
        self.authorize.side_effect=[True,False]
        self.retrieve.side_effect=lambda auth,plan:RetrievalResult(status="no_evidence" if self.authorize(auth) else "unauthorized")
        self.assertEqual(self.app.query(self.auth,"보상").status,"unauthorized")
        self.guard.check.assert_called_once();self.planner.plan.assert_called_once()
        self.assertEqual(self.authorize.call_count,2)
        self.retrieve.assert_called_once()
        self.lookup.assert_not_called();self.generator.assert_not_called()

    def test_audit_failure_cannot_unlock_a_rejected_plan(self):
        self.guard.check.return_value=InputVerdict(status="attack",reason_code="ATTACK_DETECTED")
        self.record.side_effect=RuntimeError("audit unavailable")
        self.assertEqual(self.app.query(self.auth,"공격").status,"unavailable")
        self.assert_no_reads()

    def test_worker_is_joined_before_rejection_returns(self):
        finished=Event()
        def plan(question):
            try:return self.plan
            finally:finished.set()
        self.planner.plan.side_effect=plan
        self.guard.check.return_value=InputVerdict(status="attack",reason_code="ATTACK_DETECTED")
        self.assertEqual(self.app.query(self.auth,"공격").status,"blocked")
        self.assertTrue(finished.is_set())
        self.assert_no_reads()


if __name__=="__main__":unittest.main()
