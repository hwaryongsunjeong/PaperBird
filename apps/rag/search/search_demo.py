"""CPU embedding demo using synthetic documents. No guardrail/LLM integration."""

import argparse
from pathlib import Path

from check_fixtures import load_fixtures
from contracts import AuthContext, SearchPlan
from retrieval import CpuMiniLM, LocalIndex, LocalPermissionStore, RetrievalService


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--question", default="이번 주 보상 안내 개선 목표는?")
    parser.add_argument("--user", default="alice", help="Synthetic fixture user only")
    parser.add_argument("--workspace", default="studio-a")
    parser.add_argument("--offline", action="store_true", help="Use downloaded model files only")
    args = parser.parse_args()
    fixtures = load_fixtures()
    auth = AuthContext(request_id="local-demo", user_id=args.user, workspace_id=args.workspace)
    permissions = LocalPermissionStore(fixtures)
    if not permissions.authenticated(auth):
        print('Result: unauthorized')
        return 1
    try:
        encoder = CpuMiniLM(str(Path(__file__).parent / ".cache"), offline=args.offline)
        service = RetrievalService(LocalIndex(fixtures, encoder), permissions)
        # Explicit test-only planner substitute. No external HTTP server is provided.
        plan = SearchPlan(classification="work_related", query=args.question)
        result = service.retrieve(auth, plan)
    except Exception:
        print("CPU model/search unavailable. Check model download and local cache; no fallback model was used.")
        return 1
    print(result.model_dump_json(indent=2))
    print(f"Audit events: {len(service.audit)} (metadata only)")
    return 0 if result.status != "unavailable" else 1


if __name__ == "__main__":
    raise SystemExit(main())
