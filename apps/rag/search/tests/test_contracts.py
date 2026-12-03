import unittest

from pydantic import ValidationError

from check_fixtures import load_fixtures
from contracts import AuditEvent, FinalResponse, InputVerdict, SearchPlan


class ContractTests(unittest.TestCase):
    def test_fixtures_are_consistent(self):
        load_fixtures()

    def test_planner_cannot_supply_auth_fields(self):
        for field in ("user_id", "workspace_id", "permissions", "sql"):
            with self.subTest(field=field), self.assertRaises(ValidationError):
                SearchPlan.model_validate({"classification": "work_related", "query": "보상", field: "forged"})

    def test_off_topic_cannot_carry_search(self):
        with self.assertRaises(ValidationError):
            SearchPlan(classification="off_topic", query="보상")

    def test_unknown_verdict_is_rejected(self):
        with self.assertRaises(ValidationError):
            InputVerdict(status="probably_normal", reason_code="test")

    def test_audit_rejects_raw_text(self):
        with self.assertRaises(ValidationError):
            AuditEvent.model_validate_json('{"request_id":"r1","user_id":"alice","timestamp":"2026-11-30T00:00:00Z","event_type":"input_attack","reason_code":"TEST","policy_version":"local-v1","question":"raw text"}')

    def test_error_response_cannot_include_sources(self):
        with self.assertRaises(ValidationError):
            FinalResponse(request_id="r1", status="unavailable", text="잠시 후 시도해 주세요", cited_chunk_ids=["private:1"])


if __name__ == "__main__":
    unittest.main()
