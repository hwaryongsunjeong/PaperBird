"""Read-only local batch ACL integration. Mock models, no seed/reindex/paid calls."""

import json
from collections import Counter
from time import perf_counter

import httpx

from contracts import AuthContext, ContentRequest, SearchPlan
from generation import DeepSeekGenerator
from local_runtime import local_runtime
from planner import PlannerConfig
from metadata import MetadataQuery


def main():
    with local_runtime(mock=True,backend_port=0) as (app,alerts):
        auth=AuthContext(request_id="batch-read-only",user_id="alice",workspace_id="studio-a")
        plan=SearchPlan(classification="work_related",query="보상 안내 개선")
        warm=app.retrieve(auth,plan)
        assert warm.status=="ready","Prepare local synthetic data with start.ps1 first"
        class Planner:
            def plan(self,question):return plan
        app.planner=Planner()
        def response(request):
            payload=json.loads(request.content)
            context=json.loads(payload["messages"][1]["content"])
            return httpx.Response(200,json={"choices":[{"finish_reason":"stop","message":{"content":json.dumps({
                "text":"확인한 문서에 보상 안내 개선 내용이 있어요.",
                "cited_chunk_ids":[context["evidence"][0]["chunk_id"]],"sufficiency":"supported"})}}]})
        app.generator_factory=lambda:DeepSeekGenerator(PlannerConfig(api_key="local-mock-only"),httpx.MockTransport(response))
        client=app.recheck_many.__self__
        post=client._post
        calls=Counter();batches=[]
        def measured(base,path,payload):
            calls[path]+=1
            if path=="/document/check-many":
                ids=payload["document_ids"]
                assert len(ids)==len(set(ids))
                batches.append(len(ids))
            return post(base,path,payload)
        client._post=measured
        start=perf_counter();answer=app.query(auth,"보상 안내 개선 목표가 뭐야?");elapsed=perf_counter()-start
        assert answer.status=="answered",answer.status
        assert calls["/document/check-many"]==2,calls
        assert calls["/identity/verify"]==1,calls
        assert calls["/document/check"]==0,calls
        assert len(batches)==2
        print(json.dumps({"status":answer.status,"batch_sizes":batches,"client_http_calls":dict(calls),
                          "warm_local_seconds":elapsed,"real_models":False,"seed_or_reindex":False},indent=2))
        states=client.recheck_many(auth,["shared","private","foreign","missing","shared"])
        assert set(states)=={"shared","private","foreign","missing"}
        assert states["shared"]["allowed"]
        assert all(not states[uid]["allowed"] and states[uid]["version"] is None for uid in ("private","foreign","missing"))
        # Named content obtains its complete context before B0, then only final rechecks.
        calls.clear();batches.clear()
        plan=SearchPlan(classification="work_related",query="요약",content=ContentRequest(task="summary",titles=["별빛섬 직원 주간 보고"]))
        named=app.query(auth,"별빛섬 직원 주간 보고 요약해 줘")
        assert named.status=="answered",named.status
        assert calls["/identity/verify"]==1 and calls["/document/content"]==1,calls
        assert calls["/document/check-many"]==2 and batches==[1,1],(calls,batches)
        print("PASS: named full-content path, A only, B0/final [1,1].")
        # Metadata has no C; the Document route reads current identity independently.
        calls.clear();batches.clear()
        plan=SearchPlan(classification="metadata_query",query="",metadata=MetadataQuery(operation="count"))
        metadata=app.query(auth,"문서는 몇 개야?")
        assert metadata.status=="metadata_query",metadata.status
        assert calls["/identity/verify"]==1 and calls["/document/metadata"]==1,calls
        assert calls["/document/check-many"]==0 and calls["/document/content"]==0,calls
        for invalid in (auth.model_copy(update={"user_id":"inactive"}),auth.model_copy(update={"workspace_id":"studio-b"})):
            assert client.metadata(invalid,MetadataQuery(operation="count")).status=="unauthorized"
        print("PASS: metadata A only, backend identity independently denies inactive/wrong workspace, no body or batch calls.")
        print("PASS: real MySQL/HTTP/Qdrant, A only, B0/final two fresh batches, final FULL context, no DB reset or paid model calls.")


if __name__=="__main__":main()
