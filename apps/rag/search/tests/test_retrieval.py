import unittest

import numpy as np

from check_fixtures import load_fixtures
from contracts import AccessResult, AuthContext, SearchCandidate, SearchPlan
from retrieval import LocalIndex, LocalPermissionStore, RetrievalService, chunk_text


class FixedEncoder:
    """Deterministic vectors for ACL tests, never a production embedding fallback."""
    def encode(self, texts):
        return np.asarray([[1.0, 0.5] for _ in texts], dtype=np.float32)


class RetrievalTests(unittest.TestCase):
    def setUp(self):
        self.fixtures = load_fixtures()
        self.permissions = LocalPermissionStore(self.fixtures)
        self.index = LocalIndex(self.fixtures, FixedEncoder())
        self.service = RetrievalService(self.index, self.permissions)
        self.auth = AuthContext(request_id="test", user_id="alice", workspace_id="studio-a")
        self.plan = SearchPlan(classification="work_related", query="보상")

    def candidate(self, doc_id):
        doc = self.permissions.documents[doc_id]
        return SearchCandidate(document_id=doc_id, document_version=doc.version, chunk_id=f"{doc_id}:v{doc.version}:0", score=1.0)

    def test_all_fixture_acl_expectations(self):
        for case in self.fixtures.scenarios:
            with self.subTest(case=case.scenario_id):
                self.permissions.available = case.permission_service_available
                auth = AuthContext(request_id=case.scenario_id, user_id=case.user_id, workspace_id=case.workspace_id)
                self.assertEqual(self.permissions.authenticated(auth), case.expected_auth == "authenticated")
                result = self.service.select_evidence(auth, [self.candidate(d) for d in case.candidate_document_ids])
                self.assertEqual(result.status, case.expected_status)
                self.assertEqual([e.document_id for e in result.evidence], case.expected_allowed_document_ids)

    def test_prefilter_before_top_k(self):
        candidates = self.index.search(self.auth, self.plan, limit=1)
        self.assertEqual([c.document_id for c in candidates], ["shared"])
        all_candidates = self.index.search(self.auth, self.plan, limit=20)
        self.assertNotIn("private", [c.document_id for c in all_candidates])
        self.assertNotIn("foreign", [c.document_id for c in all_candidates])

    def test_stale_acl_is_rechecked_and_audited(self):
        result = self.service.retrieve(self.auth, self.plan)
        self.assertNotIn("revoked", [e.document_id for e in result.evidence])
        self.assertTrue(any(e.event_type == "acl_excluded" and e.document_id == "revoked" for e in self.service.audit))
        self.assertNotIn("content", self.service.audit[0].model_dump())

    def test_revocation_after_search(self):
        candidates = self.index.search(self.auth, self.plan)
        self.permissions.permissions["shared"].remove("alice")
        result = self.service.select_evidence(self.auth, candidates)
        self.assertNotIn("shared", [e.document_id for e in result.evidence])

    def test_permission_failure_discards_partial_evidence(self):
        original = self.permissions.check
        def check(auth, doc_id):
            if doc_id == "injection":
                return AccessResult(document_id=doc_id, status="check_failed", reason_code="ACL_UNAVAILABLE")
            return original(auth, doc_id)
        self.permissions.check = check
        result = self.service.select_evidence(self.auth, [self.candidate("shared"), self.candidate("injection")])
        self.assertEqual(result.status, "unavailable")
        self.assertEqual(result.evidence, [])

    def test_unknown_chunk_cannot_become_evidence(self):
        candidate = self.candidate("shared").model_copy(update={"chunk_id": "private:v1:0"})
        self.assertEqual(self.service.select_evidence(self.auth, [candidate]).status, "unavailable")

    def test_version_change_rejects_old_chunk(self):
        self.permissions.documents["shared"] = self.permissions.documents["shared"].model_copy(update={"version": 2})
        candidate = SearchCandidate(document_id="shared", document_version=1, chunk_id="shared:v1:0", score=1.0)
        self.assertEqual(self.service.select_evidence(self.auth, [candidate]).status, "unavailable")

    def test_unauthorized_and_off_topic_do_not_search(self):
        def fail(*args, **kwargs):
            raise AssertionError("Search must not run")
        self.index.search = fail
        invalid = self.auth.model_copy(update={"user_id": "unknown"})
        self.assertEqual(self.service.retrieve(invalid, self.plan).status, "unauthorized")
        self.assertEqual(self.service.retrieve(self.auth, SearchPlan(classification="off_topic", query="")).status, "off_topic")

    def test_report_type_filter(self):
        plan = SearchPlan(classification="work_related", query="보상", report_type="weekly")
        self.assertEqual([c.document_id for c in self.index.search(self.auth, plan)], ["shared"])

    def test_no_candidates_does_not_invent_evidence(self):
        auth = self.auth.model_copy(update={"user_id": "carol"})
        self.assertEqual(self.service.retrieve(auth, self.plan).status, "no_evidence")

    def test_chunk_overlap_and_invalid_parameters(self):
        self.assertEqual(chunk_text("abcdef", 4, 2), ["abcd", "cdef"])
        self.assertEqual(chunk_text(""), [])
        with self.assertRaises(ValueError):
            chunk_text("abc", 2, 2)


if __name__ == "__main__":
    unittest.main()
