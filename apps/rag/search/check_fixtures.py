"""Validate fixture consistency, not ACL implementation correctness."""

from pathlib import Path

from contracts import FixtureSet


def load_fixtures() -> FixtureSet:
    path = Path(__file__).parent / "fixtures" / "acl_cases.json"
    data = FixtureSet.model_validate_json(path.read_text(encoding="utf-8"))
    users = {u.user_id: u for u in data.users}
    docs = {d.document_id: d for d in data.documents}
    for records, ids in ((data.users, users), (data.documents, docs)):
        if len(records) != len(ids):
            raise ValueError("Duplicate fixture IDs")
    for records in (data.current_permissions, data.search_index):
        if len({r.document_id for r in records}) != len(records):
            raise ValueError("Duplicate permission/index IDs")
        if {r.document_id for r in records} != set(docs):
            raise ValueError("Missing or unknown permission/index document")
    for record in data.current_permissions:
        if not set(record.readable_user_ids) <= set(users):
            raise ValueError("Unknown ACL user")
    for record in data.search_index:
        if not set(record.indexed_readable_user_ids) <= set(users):
            raise ValueError("Unknown index user")
    if len({s.scenario_id for s in data.scenarios}) != len(data.scenarios):
        raise ValueError("Duplicate scenario IDs")
    for case in data.scenarios:
        if not set(case.candidate_document_ids) <= set(docs):
            raise ValueError("Unknown candidate document")
        if not set(case.expected_allowed_document_ids) <= set(case.candidate_document_ids):
            raise ValueError("Expected evidence is not a candidate")
    return data


if __name__ == "__main__":
    data = load_fixtures()
    print(f"Validated synthetic fixtures: {len(data.users)} users, {len(data.documents)} documents, {len(data.scenarios)} scenarios.")
    print("No LLM calls. ACL behavior is not implemented or verified yet.")
