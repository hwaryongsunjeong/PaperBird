"""Real local MySQL/HTTP/Qdrant checks; mock LLMs, no paid API calls."""

import json
from pathlib import Path
from threading import Thread

import httpx

import local_stack
from backend_client import BackendClient, BackendConfig
from contracts import AuthContext
from metadata import MetadataQuery
from policy_backend import seed_policy
from retrieval import CpuMiniLM
from contracts import InputVerdict
from planner import DeepSeekPlanner, PlannerConfig
from service import OmokiService
from output_guardrail import OutputGuardrail, OutputPolicy
from contracts import ContentRequest, SearchPlan
from generation import DeepSeekGenerator


def main():
    local_stack.seed()
    encoder=CpuMiniLM(str(Path(__file__).parent/".cache"),offline=True)
    local_stack.index_documents(None,encoder)
    server=local_stack.ThreadingHTTPServer(("127.0.0.1",0),local_stack.BackendHandler)
    address=f"http://127.0.0.1:{server.server_port}"
    local_stack.API=address
    Thread(target=server.serve_forever,daemon=True).start()
    client=BackendClient(BackendConfig(identity_base_url=address,document_base_url=address))
    def auth(uid):return AuthContext(request_id="policy-live-local",user_id=uid,workspace_id="studio-a")
    def check(uid,did):return client.recheck(auth(uid),did)["allowed"]
    try:
        result=client.metadata(auth("carol"),MetadataQuery(operation="count"))
        assert result.count==20 and result.records==[],result
        result=client.metadata(auth("admin"),MetadataQuery(title="가상 게임"))
        assert result.count==1
        assert set(result.records[0].model_dump())=={"title","created_at","creator","authors"}
        assert not check("admin","shared") and not check("carol","shared")
        assert check("bob","employee-submitted") and not check("bob","employee-draft")
        assert check("exec","lead-document") and not check("exec","employee-submitted")
        assert check("carol","cancelled") and not check("carol","rejected")
        assert not check("exec2","executive-document")
        assert not check("admin","absa")  # Product policy exception does not enable Omoki ABSA.
        assert check("alice","executive-document")
        assert not check("alice","foreign") and not check("alice","other-game-doc")
        assert not client.authorize(auth("inactive"))
        assert client.metadata(auth("admin"),MetadataQuery(status="submitted")).status=="unsupported"
        # Full service with mocked input/Planner, real Document HTTP/MySQL, no answer model.
        class NormalGuard:
            def check(self,question):return InputVerdict(status="normal",reason_code="ALLOWED")
        def fail_model():raise AssertionError("Metadata must not invoke answer model")
        def fail_search(*args):raise AssertionError("Metadata must not invoke vector search")
        body={"classification":"metadata_query","query":"","report_type":None,"small_talk_kind":None,
              "metadata":{"operation":"count","author":"me"}}
        planner=DeepSeekPlanner(PlannerConfig(api_key="local-mock-only"),httpx.MockTransport(lambda req:httpx.Response(200,
            json={"choices":[{"finish_reason":"stop","message":{"content":json.dumps(body)}}]})))
        output_policy=OutputPolicy(version="policy-test",mask_rrn=True,mask_cards=True,mask_labeled_accounts=True,max_output_chars=12000)
        app=OmokiService(NormalGuard(),planner,fail_model,lambda canaries:OutputGuardrail(output_policy,canaries),
                         client.authorize,fail_search,client.recheck,local_stack.audit,lambda *args:None,client.metadata,
                         recheck_many=client.recheck_many)
        final=app.query(auth("alice"),"내가 작성한 문서 몇 개야?")
        assert final.status=="metadata_query" and "개예요" in final.text and not final.sources,final
        # Step 6: complete named snapshots, comparison coverage and low-relevance rejection.
        targets=ContentRequest(task="compare",titles=["별빛섬 직원 주간 보고","두 팀 공동 보고"])
        compare_plan=SearchPlan(classification="work_related",query="진행 현황 비교",content=targets)
        found=local_stack.search(auth("alice"),compare_plan,encoder,backend=client.call)
        assert found.status=="ready" and {e.document_id for e in found.evidence}=={"employee-submitted","cross-team"}
        assert local_stack.search(auth("admin"),compare_plan,encoder,backend=client.call).status=="no_evidence"
        missing=compare_plan.model_copy(update={"content":ContentRequest(task="compare",titles=[targets.titles[0],"없는 문서"])})
        assert local_stack.search(auth("alice"),missing,encoder,backend=client.call).status=="no_evidence"
        unrelated=local_stack.search(auth("alice"),SearchPlan(classification="work_related",query="우주왕복선 추진 연료 계약"),encoder,backend=client.call)
        assert unrelated.status=="no_evidence",unrelated.status
        for question,expected in (("배포 점검표 공유","cross-team"),("보상 안내 문의 처리 14건","employee-submitted")):
            relevant=local_stack.search(auth("alice"),SearchPlan(classification="work_related",query=question),encoder,backend=client.call)
            assert relevant.status=="ready" and relevant.evidence[0].document_id==expected,(question,[e.document_id for e in relevant.evidence])
        app.planner=type("FixedPlan",(),{"plan":lambda self,q:compare_plan})()
        app.retrieve=lambda auth,plan:local_stack.search(auth,plan,encoder,backend=client.call)
        def answer_response(req):
            context=json.loads(json.loads(req.content)["messages"][1]["content"])
            assert context["task"]=="compare"
            assert {e["document_id"] for e in context["evidence"]}=={"employee-submitted","cross-team"}
            assert all("source_hash" not in e for e in context["evidence"])
            return httpx.Response(200,json={"choices":[{"finish_reason":"stop","message":{"content":json.dumps({
                "text":"직원 주간 보고의 처리 건수는 14건, 공동 보고는 33건이에요.",
                "cited_chunk_ids":["employee-submitted:v1:0","cross-team:v1:0"],"sufficiency":"supported"})}}]})
        app.generator_factory=lambda:DeepSeekGenerator(PlannerConfig(api_key="local-mock-only"),httpx.MockTransport(answer_response))
        compared=app.query(auth("alice"),"두 보고서의 처리 현황을 비교해줘")
        assert compared.status=="answered" and len(compared.sources)==2,compared
        # Same-version body mutation must invalidate indexed evidence, not reuse a stale summary.
        with local_stack.db("document") as c:
            c.execute("SELECT record FROM local_policy_documents WHERE document_id='employee-submitted'")
            original_body=c.fetchone()["record"]
        try:
            changed=json.loads(original_body);changed["content"]+="\n추가된 최신 계획이다."
            with local_stack.db("document") as c:
                c.execute("UPDATE local_policy_documents SET record=%s WHERE document_id='employee-submitted'",(json.dumps(changed),))
            stale=local_stack.search(auth("alice"),SearchPlan(classification="work_related",query="보상 안내"),encoder,backend=client.call)
            assert stale.status=="unavailable" and not stale.evidence
            fresh=local_stack.search(auth("alice"),compare_plan,encoder,backend=client.call)
            assert fresh.status=="ready" and any("추가된 최신 계획" in e.content for e in fresh.evidence)
        finally:
            with local_stack.db("document") as c:
                c.execute("UPDATE local_policy_documents SET record=%s WHERE document_id='employee-submitted'",(original_body,))
        # Actual grant revocation while indexed readers remain unchanged.
        with local_stack.db("document") as c:
            c.execute("SELECT record FROM local_policy_documents WHERE document_id='reference'")
            original=c.fetchone()["record"]
        try:
            assert check("erin","reference")
            record=json.loads(original);record["reference_ids"]=[]
            with local_stack.db("document") as c:
                c.execute("UPDATE local_policy_documents SET record=%s WHERE document_id='reference'",(json.dumps(record),))
            assert not check("erin","reference")
            found=local_stack.search(auth("erin"),SearchPlan(classification="work_related",query="보상 안내 개선"),encoder,backend=client.call)
            assert found.status in ("ready","no_evidence"),found.status
            assert "reference" not in {e.document_id for e in found.evidence}
        finally:
            with local_stack.db("document") as c:
                c.execute("UPDATE local_policy_documents SET record=%s WHERE document_id='reference'",(original,))
        # Existing DB ownership rule still holds.
        import pymysql
        try:
            with local_stack.db("rag") as c:c.execute("SELECT record FROM document.local_policy_documents")
        except pymysql.MySQLError:pass
        else:raise AssertionError("RAG account read Document schema")
        print("PASS: real MySQL/HTTP metadata count, four-field projection, role/draft/cancel/reject policy,")
        print("cross-workspace isolation, inactive user, current-reference revocation with stale Qdrant, schema isolation.")
        print("No DeepSeek calls. Synthetic local data only.")
        print("PASS: named full snapshots, two-source comparison, irrelevant-query rejection, same-version body hash checks.")
    finally:
        server.shutdown();server.server_close()


if __name__=="__main__":main()
