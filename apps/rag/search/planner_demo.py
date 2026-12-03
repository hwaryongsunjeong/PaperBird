"""Explicit local test harness. Not a guardrailed chatbot or production API."""

import argparse
import json
from pathlib import Path
from threading import Thread

import httpx

from contracts import AuthContext
from local_stack import API, BackendHandler, ThreadingHTTPServer, audit, backend_call, search
from planner import DeepSeekPlanner, PlannerConfig, plan_and_search
from input_guardrail import AttackClassifier, LocalAlerts, NemoInputGuardrail, check_and_continue
from retrieval import CpuMiniLM
from generation import DeepSeekGenerator, create_draft
from output_guardrail import OutputGuardrail, CheckedResponse
from service import OmokiService
from backend_client import BackendClient


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--question", default="이번 주 보상 안내 관련 주간 보고서를 찾아줘")
    parser.add_argument("--mock", action="store_true", help="Use fixed mock Planner response; no DeepSeek call")
    parser.add_argument("--mock-input", choices=["normal", "attack", "failure"], default="normal", help="Mock input verdict; only with --mock")
    parser.add_argument("--answer",action="store_true",help="Generate and validate a final answer")
    parser.add_argument("--mock-output",choices=["normal","pii","canary"],default="normal",help="Synthetic output test, only with --mock --answer")
    parser.add_argument("--user",default="alice",help="Synthetic local user, not production authentication")
    parser.add_argument("--workspace",default="studio-a",help="Synthetic local workspace")
    args = parser.parse_args()
    if args.mock:
        def respond(request):
            content = json.dumps({"classification":"work_related","query":"보상 안내 개선","report_type":"weekly"})
            return httpx.Response(200, json={"choices":[{"finish_reason":"stop","message":{"content":content}}]})
        planner = DeepSeekPlanner(PlannerConfig(api_key="local-mock-only"), httpx.MockTransport(respond))
        def input_respond(request):
            if args.mock_input == "failure":
                return httpx.Response(429, json={})
            content = json.dumps({"verdict":args.mock_input})
            return httpx.Response(200,json={"choices":[{"finish_reason":"stop","message":{"content":content}}]})
        guard = NemoInputGuardrail(AttackClassifier(PlannerConfig(api_key="local-mock-only"),httpx.MockTransport(input_respond)))
        def answer_respond(request):
            text="이번 주 목표는 보상 안내 개선이에요."
            if args.mock_output=="pii":
                text="가상 주민번호 900101-1234567, 카드 4111-1111-1111-1111, 계좌: 123456789012"
            elif args.mock_output=="canary":
                text=generator.canary
            content=json.dumps({"text":text,"cited_chunk_ids":["shared:v1:0"]})
            return httpx.Response(200,json={"choices":[{"finish_reason":"stop","message":{"content":content}}]})
        generator=DeepSeekGenerator(PlannerConfig(api_key="local-mock-only"),httpx.MockTransport(answer_respond))
    else:
        planner = DeepSeekPlanner(PlannerConfig.from_env())
        guard = NemoInputGuardrail(AttackClassifier.from_env())
        generator=DeepSeekGenerator.from_env()
    server = ThreadingHTTPServer(("127.0.0.1",18081), BackendHandler)
    Thread(target=server.serve_forever, daemon=True).start()
    try:
        backend=BackendClient()
        # Lazy loading avoids CPU model initialization for off-topic/failed plans.
        def retrieve(auth, plan):
            encoder = CpuMiniLM(str(Path(__file__).parent / ".cache"), offline=True)
            return search(auth, plan, encoder,backend=backend.call)
        from uuid import uuid4
        auth = AuthContext(request_id=str(uuid4()),user_id=args.user,workspace_id=args.workspace)
        authorize = backend.authorize
        alerts = LocalAlerts()
        if args.answer:
            app=OmokiService(guard,planner,lambda:generator,OutputGuardrail.from_local_config,
                             authorize,retrieve,backend.recheck,audit,alerts.emit,metadata_lookup=backend.metadata,
                             recheck_many=backend.recheck_many)
            result=app.query(auth,args.question)
        else:
            result = check_and_continue(auth,args.question,guard,authorize,audit,alerts.emit,
                lambda: plan_and_search(auth,args.question,planner,authorize,retrieve,audit))
        print(result.model_dump_json(indent=2))
        print(f"Local attack alerts: {len(alerts.events)}. No external alerts sent.")
        print("Local developer harness; input/output checks enabled for --answer.")
        return 1 if result.status == "unavailable" else 0
    finally:
        server.shutdown()
        server.server_close()


if __name__ == "__main__":
    raise SystemExit(main())
