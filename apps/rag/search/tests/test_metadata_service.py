import unittest
from unittest.mock import Mock

from contracts import AuthContext, InputVerdict, SearchPlan
from document_policy import DocumentPolicy, load_policy_fixture
from metadata import MetadataQuery, MetadataResult, lookup_metadata
from output_guardrail import OutputGuardrail, OutputPolicy
from service import OmokiService


class MetadataServiceTests(unittest.TestCase):
    def setUp(self):
        data=load_policy_fixture()
        self.policy=DocumentPolicy(data.users,data.documents)
        self.auth=AuthContext(request_id="service-meta",user_id="carol",workspace_id="studio-a")
        self.guard=Mock()
        self.guard.check.return_value=InputVerdict(status="normal",reason_code="ALLOWED")
        self.planner=Mock()
        self.retrieval=Mock(side_effect=AssertionError("No vector search"))
        self.generation=Mock(side_effect=AssertionError("No answer model"))
        self.audit=Mock()
        policy=OutputPolicy(version="test",mask_rrn=True,mask_cards=True,mask_labeled_accounts=True,max_output_chars=12000)
        self.lookup=Mock(side_effect=lambda auth,q:lookup_metadata(self.policy,auth,q))
        self.app=OmokiService(self.guard,self.planner,self.generation,lambda canaries:OutputGuardrail(policy,canaries),
                              lambda auth:self.policy.user(auth) is not None,self.retrieval,Mock(),self.audit,Mock(),self.lookup)

    def ask(self,**kwargs):
        self.planner.plan.return_value=SearchPlan(classification="metadata_query",query="",metadata=MetadataQuery(**kwargs))
        return self.app.query(self.auth,"가상 메타데이터 질문")

    def test_list_runs_guard_and_returns_four_fields_without_body(self):
        result=self.ask(title="가상 게임")
        self.assertEqual(result.status,"metadata_query")
        self.assertIn("가상 게임 주간 보고",result.text)
        self.assertNotIn("보상 안내 개선",result.text)
        self.assertEqual(result.sources,[])
        self.retrieval.assert_not_called()
        self.generation.assert_not_called()
        self.guard.check.assert_called_once()

    def test_count_is_formatted_without_answer_model(self):
        self.assertIn("13개",self.ask(operation="count").text)
        self.generation.assert_not_called()

    def test_private_filter_gets_fixed_restriction_notice(self):
        result=self.ask(status="submitted")
        self.assertEqual(result.status,"metadata_restricted")
        self.assertNotIn("13개",result.text)
        self.retrieval.assert_not_called()

    def test_backend_failure_has_no_fallback(self):
        self.lookup.side_effect=RuntimeError("private backend failure")
        result=self.ask()
        self.assertEqual(result.status,"unavailable")
        self.assertNotIn("private",result.text)
        self.generation.assert_not_called()
        self.retrieval.assert_not_called()

    def test_output_is_sanitized_even_without_generation(self):
        self.policy.documents["shared"].title="계좌번호: 123456789012"
        result=self.ask(title="계좌번호")
        self.assertIn("[계좌번호 마스킹]",result.text)
        self.assertNotIn("123456789012",result.text)

    def test_auth_failure_stops_metadata_and_all_models(self):
        self.auth=self.auth.model_copy(update={"workspace_id":"studio-b"})
        self.assertEqual(self.ask().status,"unauthorized")
        self.lookup.assert_not_called()
        self.planner.plan.assert_not_called()
        self.guard.check.assert_not_called()

    def test_input_attack_stops_metadata(self):
        self.guard.check.return_value=InputVerdict(status="attack",reason_code="ATTACK_DETECTED")
        self.assertEqual(self.ask().status,"blocked")
        self.lookup.assert_not_called()

    def test_metadata_rechecks_identity_after_planner_without_auth_b(self):
        for change in ({"active":False},{"workspace_id":"studio-b"}):
            with self.subTest(change=change):
                self.setUp()
                def plan(question):
                    for key,value in change.items():setattr(self.policy.users[self.auth.user_id],key,value)
                    return SearchPlan(classification="metadata_query",query="",metadata=MetadataQuery())
                self.planner.plan.side_effect=plan
                answer=self.app.query(self.auth,"문서 목록")
                self.assertEqual(answer.status,"unauthorized")
                self.assertEqual(answer.sources,[])
                self.lookup.assert_called_once()

    def test_metadata_enforces_current_company_and_document_scope(self):
        def plan(question):
            self.policy.users[self.auth.user_id].organization_id="another-company"
            return SearchPlan(classification="metadata_query",query="",metadata=MetadataQuery(operation="count"))
        self.planner.plan.side_effect=plan
        result=self.app.query(self.auth,"문서 수")
        self.assertEqual(result.status,"metadata_query")
        self.assertIn("0개",result.text)
        self.assertNotIn("13개",result.text)

    def test_metadata_applies_permission_changes_after_planner(self):
        target=self.policy.documents["private"]
        self.assertTrue(self.policy.metadata_allowed(self.auth,target))
        def plan(question):
            target.team_ids=["different-team"]
            return SearchPlan(classification="metadata_query",query="",metadata=MetadataQuery(title=target.title))
        self.planner.plan.side_effect=plan
        result=self.app.query(self.auth,"문서 목록")
        self.assertEqual(result.status,"metadata_query")
        self.assertFalse(self.policy.metadata_allowed(self.auth,target))
        self.assertNotIn(target.title,result.text)
        self.retrieval.assert_not_called();self.generation.assert_not_called()

    def test_missing_conditions_asks_instead_of_unscoped_query(self):
        self.planner.plan.return_value=SearchPlan(classification="metadata_query",query="")
        result=self.app.query(self.auth,"문서 찾아줘")
        self.assertEqual(result.status,"clarification")
        self.lookup.assert_not_called()

    def test_unexpected_body_field_from_backend_is_rejected(self):
        self.lookup.side_effect=None
        self.lookup.return_value={"status":"ok","count":1,"records":[{"title":"x","created_at":"2026-12-01", "creator":"x","authors":["x"],"content":"secret"}]}
        self.assertEqual(self.ask().status,"unavailable")


if __name__=="__main__":unittest.main()
