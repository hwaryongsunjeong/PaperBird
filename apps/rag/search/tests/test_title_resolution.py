"""Natural report/report-document wording must share one permission-scoped resolver."""
import unittest

from contracts import AuthContext, ContentRequest
from content_backend import read_named_content
from document_policy import DocumentPolicy, load_policy_fixture
from evidence_selection import check_complete_targets
from metadata import MetadataQuery, lookup_metadata


class TitleResolutionTests(unittest.TestCase):
    def setUp(self):
        fixture=load_policy_fixture()
        self.policy=DocumentPolicy(fixture.users,fixture.documents)
        self.auth=AuthContext(request_id="title-resolution",user_id="alice",workspace_id="studio-a")

    def test_report_suffix_alias_resolves_nonempty_current_body(self):
        request=ContentRequest(task="summary",titles=["가상 게임 주간 보고서"])
        result=read_named_content(self.policy,self.auth,request)
        self.assertEqual(result.status,"ready")
        self.assertEqual({e.document_id for e in result.evidence},{"shared"})
        self.assertTrue(all(e.content.strip() for e in result.evidence))
        self.assertTrue(check_complete_targets(result.evidence,request))

    def test_comparison_coverage_uses_same_alias_rule(self):
        request=ContentRequest(task="compare",titles=["가상 게임 주간 보고서","별빛섬 직원 주간 보고서"])
        result=read_named_content(self.policy,self.auth,request)
        self.assertEqual(result.status,"ready")
        self.assertTrue(check_complete_targets(result.evidence,request))

    def test_exact_literal_title_takes_priority_over_alias(self):
        second=self.policy.documents["employee-submitted"]
        second.title="가상 게임 주간 보고서"
        request=ContentRequest(task="summary",titles=[second.title])
        result=read_named_content(self.policy,self.auth,request)
        self.assertEqual({e.document_id for e in result.evidence},{second.document_id})
        self.assertTrue(check_complete_targets(result.evidence,request))

    def test_alias_ambiguity_does_not_choose_arbitrarily(self):
        self.policy.documents["employee-submitted"].title="가상 게임 주간 보고"
        result=read_named_content(self.policy,self.auth,ContentRequest(task="summary",titles=["가상 게임 주간 보고서"]))
        self.assertEqual(result.status,"clarification")
        self.assertEqual(result.evidence,[])

    def test_alias_does_not_bypass_body_permission_or_scope(self):
        for title in ("가상 작성자 전용 보고서","다른 회사 주간 보고서"):
            with self.subTest(title=title):
                result=read_named_content(self.policy,self.auth,ContentRequest(task="summary",titles=[title]))
                self.assertEqual(result.status,"no_evidence")
                self.assertEqual(result.evidence,[])

    def test_alias_is_supported_by_metadata_title_lookup(self):
        result=lookup_metadata(self.policy,self.auth,MetadataQuery(title="가상 게임 주간 보고서"))
        self.assertEqual(result.status,"ok")
        self.assertEqual([r.title for r in result.records],["가상 게임 주간 보고"])


if __name__=="__main__":unittest.main()
