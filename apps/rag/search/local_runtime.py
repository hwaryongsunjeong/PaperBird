"""Create a local-only runtime with MySQL/Qdrant and loopback backend stand-ins."""

import json
from contextlib import contextmanager
from pathlib import Path
from threading import Thread

import httpx

from backend_client import BackendClient, BackendConfig
import local_stack
from generation import DeepSeekGenerator
from input_guardrail import AttackClassifier, LocalAlerts, NemoInputGuardrail
from local_stack import BackendHandler, ThreadingHTTPServer, audit, search
from output_guardrail import OutputGuardrail
from planner import DeepSeekPlanner, PlannerConfig
from retrieval import CpuMiniLM
from service import OmokiService


def mock_reply(content):
    return httpx.Response(200,json={"choices":[{"finish_reason":"stop","message":{"content":json.dumps(content)}}]})


@contextmanager
def local_runtime(mock=False,backend_port=18081):
    server=ThreadingHTTPServer(("127.0.0.1",backend_port),BackendHandler)
    address=f"http://127.0.0.1:{server.server_port}"
    previous_api=local_stack.API
    local_stack.API=address
    Thread(target=server.serve_forever,daemon=True).start()
    try:
        backend=BackendClient(BackendConfig(identity_base_url=address,document_base_url=address))
        alerts=LocalAlerts()
        if mock:
            config=PlannerConfig(api_key="local-mock-only")
            guard=NemoInputGuardrail(AttackClassifier(config,httpx.MockTransport(lambda req:mock_reply({"verdict":"normal"}))))
            planner=DeepSeekPlanner(config,httpx.MockTransport(lambda req:mock_reply({"classification":"work_related","query":"보상 안내 개선","report_type":"weekly"})))
            def generator_factory():
                return DeepSeekGenerator(config,httpx.MockTransport(lambda req:mock_reply({"text":"이번 주 목표는 보상 안내 개선입니다.","cited_chunk_ids":["shared:v1:0"]})))
        else:
            guard=NemoInputGuardrail(AttackClassifier.from_env())
            planner=DeepSeekPlanner(PlannerConfig.from_env())
            generator_factory=DeepSeekGenerator.from_env
        cache={}
        def retrieve(auth,plan):
            if "encoder" not in cache:
                cache["encoder"]=CpuMiniLM(str(Path(__file__).parent/".cache"),offline=True)
            return search(auth,plan,cache["encoder"],backend=backend.call)
        app=OmokiService(guard,planner,generator_factory,OutputGuardrail.from_local_config,
                         backend.authorize,retrieve,backend.recheck,audit,alerts.emit,metadata_lookup=backend.metadata,
                         recheck_many=backend.recheck_many)
        yield app,alerts
    finally:
        server.shutdown()
        server.server_close()
        local_stack.API=previous_api

