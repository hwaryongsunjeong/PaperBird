"""Local infrastructure integration. All credentials/endpoints are synthetic/local."""

import argparse
import json
from contextlib import contextmanager
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from uuid import NAMESPACE_URL, uuid5

import httpx
import pymysql

from check_fixtures import load_fixtures
from contracts import AuditEvent, AuthContext, Evidence, SearchPlan, ContentRequest
from content_backend import read_named_content
from evidence_selection import ContentResult, RETRIEVAL_PROFILE, select_topic_evidence, keyword_scores, check_complete_targets, body_hash
from acl_batch import BatchCheckRequest, validate_batch
from retrieval import CpuMiniLM, RetrievalResult, chunk_text
from policy_backend import seed_policy, identity_context, document_context
from document_policy import DocumentPolicy, load_policy_fixture
from metadata import MetadataQuery, lookup_metadata

QDRANT = "http://127.0.0.1:16333"
COLLECTION = "omoki_local_minilm_v2"
SEARCH_POOL = 500
API = "http://127.0.0.1:18081"


@contextmanager
def db(schema):
    if schema not in ("identity", "document", "rag"):
        raise ValueError("Unknown schema")
    connection = pymysql.connect(
        host="127.0.0.1", port=13306, user=f"{schema}_app",
        password=f"omoki-local-{schema}", database=schema,
        charset="utf8mb4", cursorclass=pymysql.cursors.DictCursor,
        autocommit=True, connect_timeout=5,
    )
    try:
        with connection.cursor() as cursor:
            yield cursor
    finally:
        connection.close()


def qrequest(method, path, **kwargs):
    response = httpx.request(method, QDRANT + path, timeout=30, **kwargs)
    response.raise_for_status()
    return response.json()


def create_tables():
    with db("identity") as c:
        c.execute("CREATE TABLE IF NOT EXISTS users (user_id VARCHAR(80) PRIMARY KEY, workspace_id VARCHAR(80), active BOOLEAN)")
    with db("document") as c:
        c.execute("CREATE TABLE IF NOT EXISTS documents (document_id VARCHAR(80) PRIMARY KEY, workspace_id VARCHAR(80), version INT, title TEXT, report_type VARCHAR(30))")
        c.execute("CREATE TABLE IF NOT EXISTS permissions (document_id VARCHAR(80), user_id VARCHAR(80), PRIMARY KEY(document_id,user_id))")
    with db("rag") as c:
        c.execute("CREATE TABLE IF NOT EXISTS indexed (document_id VARCHAR(80), version INT, PRIMARY KEY(document_id,version))")
        c.execute("CREATE TABLE IF NOT EXISTS audit (id BIGINT AUTO_INCREMENT PRIMARY KEY, event JSON)")


def seed():
    """Explicitly resets only synthetic fixture rows, not schemas/volumes."""
    fixture = load_fixtures()
    create_tables()
    with db("identity") as c:
        for user in fixture.users:
            c.execute("REPLACE INTO users VALUES (%s,%s,%s)", (user.user_id, user.workspace_id, user.active))
    with db("document") as c:
        for doc in fixture.documents:
            c.execute("REPLACE INTO documents VALUES (%s,%s,%s,%s,%s)", (doc.document_id, doc.workspace_id, doc.version, doc.title, doc.report_type))
            c.execute("DELETE FROM permissions WHERE document_id=%s", (doc.document_id,))
        for entry in fixture.current_permissions:
            for user_id in entry.readable_user_ids:
                c.execute("INSERT INTO permissions VALUES (%s,%s)", (entry.document_id, user_id))
    seed_policy(db)
    return fixture


def index_documents(fixtures, encoder):
    """Local JSON documents -> CPU embeddings -> Qdrant; no cloud/emulator."""
    policy_fixture=load_policy_fixture()
    policy=DocumentPolicy(policy_fixture.users,policy_fixture.documents)
    index_acl={doc.document_id:[u.user_id for u in policy_fixture.users
               if policy.body_allowed(AuthContext(request_id="index",user_id=u.user_id,workspace_id=u.workspace_id),doc)]
               for doc in policy_fixture.documents}
    # Keep one deliberately stale grant to exercise post-search revocation checks.
    index_acl["revoked"].append("alice")
    processed = 0
    for doc in policy_fixture.documents:
        if doc.absa:
            continue  # ABSA queries and indexing remain deferred.
        chunks = chunk_text(doc.content)
        vectors = encoder.encode(chunks)
        path = f"/collections/{COLLECTION}"
        if httpx.get(QDRANT + path).status_code == 404:
            qrequest("PUT", path, json={"vectors":{"size":len(vectors[0]),"distance":"Cosine"}})
        points = []
        for i, (content, vector) in enumerate(zip(chunks, vectors, strict=True)):
            chunk_id = f"{doc.document_id}:v{doc.version}:{i}"
            payload = {"document_id":doc.document_id,"document_version":doc.version,"workspace_id":doc.workspace_id,"chunk_id":chunk_id,"title":doc.title,"content":content,"report_type":doc.report_type,"readable_user_ids":index_acl[doc.document_id],"retrieval_profile":RETRIEVAL_PROFILE,"source_hash":body_hash(doc.content)}
            points.append({"id":str(uuid5(NAMESPACE_URL, chunk_id)),"vector":vector.tolist(),"payload":payload})
        qrequest("PUT", path + "/points?wait=true", json={"points":points})
        # Remove only obsolete derived chunks of this fixture document after the new upsert.
        qrequest("POST",path+"/points/delete?wait=true",json={"filter":{"must":[
            {"key":"document_id","match":{"value":doc.document_id}},
            {"key":"workspace_id","match":{"value":doc.workspace_id}}],
            "must_not":[{"has_id":[point["id"] for point in points]}]}})
        with db("rag") as c:
            c.execute("INSERT IGNORE INTO indexed VALUES (%s,%s)", (doc.document_id, doc.version))
        processed += 1
    return processed


class BackendHandler(BaseHTTPRequestHandler):
    """Local Identity/Document stand-ins. Each route uses its own DB account."""
    def log_message(self, *args):
        pass

    def do_POST(self):
        try:
            body = json.loads(self.rfile.read(int(self.headers.get("Content-Length", 0))))
            auth = AuthContext.model_validate(body["auth"])
            # Loopback-only test server; this is not production auth.
            if self.path == "/identity/verify":
                result = {"authenticated":bool(identity_context(db,auth))}
            elif self.path == "/identity/context":
                result = {"users":[u.model_dump() for u in identity_context(db,auth)]}
            elif self.path in ("/document/check","/document/check-many","/document/metadata","/document/content"):
                ids=None
                if self.path=="/document/check-many":
                    if set(body)!={"auth","document_ids"}:raise ValueError("Invalid batch fields")
                    ids=BatchCheckRequest(document_ids=body["document_ids"]).document_ids
                elif self.path=="/document/check":
                    ids=BatchCheckRequest(document_ids=[body["document_id"]]).document_ids
                facts=backend_call("/identity/context",auth)["users"]
                policy=document_context(db,facts,ids)
                if self.path=="/document/check":
                    doc=policy.documents.get(body["document_id"])
                    allowed=bool(doc and not doc.absa and policy.body_allowed(auth,doc))
                    result={"allowed":allowed,"version":doc.version if allowed else None,
                            "content_hash":body_hash(doc.content) if allowed else None}
                elif self.path=="/document/check-many":
                    results={}
                    for uid in ids:
                        doc=policy.documents.get(uid)
                        allowed=bool(doc and not doc.absa and policy.body_allowed(auth,doc))
                        results[uid]={"allowed":allowed,"version":doc.version if allowed else None,
                                      "content_hash":body_hash(doc.content) if allowed else None}
                    result={"results":results}
                elif self.path=="/document/metadata":
                    query=MetadataQuery.model_validate(body["query"])
                    result=lookup_metadata(policy,auth,query).model_dump()
                else:
                    request=ContentRequest.model_validate(body["content"])
                    report_type=SearchPlan(classification="work_related",query="named",report_type=body.get("report_type")).report_type
                    result=read_named_content(policy,auth,request,report_type).model_dump()
            else:
                self.send_error(404)
                return
            data = json.dumps(result).encode()
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)
        except Exception:
            self.send_error(503, "Local backend unavailable")


def backend_call(path, auth, **kwargs):
    response = httpx.post(API + path, json={"auth":auth.model_dump(), **kwargs}, timeout=5)
    response.raise_for_status()
    return response.json()


def audit(auth, event_type, reason_code, document_id=None):
    policy_version="input-attack-v1" if event_type.startswith("input_") else "output-local-v1" if event_type=="output_blocked" else "local-db-v1"
    event = AuditEvent(request_id=auth.request_id,user_id=auth.user_id,timestamp=datetime.now(timezone.utc),event_type=event_type,reason_code=reason_code,document_id=document_id,policy_version=policy_version)
    with db("rag") as c:
        c.execute("INSERT INTO audit (event) VALUES (%s)", (event.model_dump_json(),))


def search(auth, plan, encoder, backend=backend_call):
    """RAG path: Qdrant + HTTP backend + rag schema only, no document DB reads."""
    try:
        if plan.classification != "work_related":
            return RetrievalResult(status=plan.classification)
        if plan.content and plan.content.titles:
            named=ContentResult.model_validate(backend("/document/content",auth,content=plan.content.model_dump(),report_type=plan.report_type))
            if named.status!="ready":return RetrievalResult(status=named.status)
            if not check_complete_targets(named.evidence,plan.content):
                return RetrievalResult(status="insufficient_evidence")
            # The body endpoint already authorizes; recheck again before returning to generation.
            ids=list(dict.fromkeys(e.document_id for e in named.evidence))
            states=validate_batch(backend("/document/check-many",auth,document_ids=ids),ids)
            for chunk in {e.document_id:e for e in named.evidence}.values():
                current=states[chunk.document_id]
                if not current["allowed"] or current["version"]!=chunk.document_version or current.get("content_hash")!=chunk.source_hash:
                    return RetrievalResult(status="unavailable")
            return RetrievalResult(status="ready",evidence=named.evidence)
        conditions = [{"key":"workspace_id","match":{"value":auth.workspace_id}}, {"key":"readable_user_ids","match":{"value":auth.user_id}}, {"key":"retrieval_profile","match":{"value":RETRIEVAL_PROFILE}}]
        if plan.report_type:
            conditions.append({"key":"report_type","match":{"value":plan.report_type}})
        result = qrequest("POST", f"/collections/{COLLECTION}/points/query", json={"query":encoder.encode([plan.query])[0].tolist(),"filter":{"must":conditions},"limit":SEARCH_POOL,"with_payload":True})
        points=result["result"]["points"]
        # Keyword match over the same pre-filtered pool; beyond SEARCH_POOL only vector rank applies.
        chunks=[Evidence.model_validate({k:p["payload"][k] for k in Evidence.model_fields}) for p in points]
        keywords=dict(zip((c.chunk_id for c in chunks),keyword_scores(plan.query,chunks),strict=True))
        points=sorted(points,key=lambda p:-(p["score"]+keywords[p["payload"]["chunk_id"]]))[:20]
        ids=BatchCheckRequest(document_ids=[point["payload"]["document_id"] for point in points]).document_ids
        states=validate_batch(backend("/document/check-many",auth,document_ids=ids),ids) if ids else {}
        scored = []
        for point in points:
            payload = point["payload"]
            current = states[payload["document_id"]]
            if not current["allowed"]:
                audit(auth, "acl_excluded", "ACCESS_DENIED", payload["document_id"])
                continue
            if current["version"] != payload["document_version"] or current.get("content_hash")!=payload.get("source_hash"):
                audit(auth, "retrieval_validation_failed", "STALE_CHUNK", payload["document_id"])
                return RetrievalResult(status="unavailable")
            scored.append((Evidence.model_validate({k:payload[k] for k in Evidence.model_fields}),point["score"]))
        evidence=select_topic_evidence(scored,plan.query,keywords)
        return RetrievalResult(status="ready" if evidence else "no_evidence", evidence=evidence)
    except Exception:
        audit(auth, "acl_check_failed", "DEPENDENCY_UNAVAILABLE")
        return RetrievalResult(status="unavailable")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("command", choices=["setup", "serve-backend", "search", "verify"])
    parser.add_argument("--question", default="이번 주 보상 안내 개선 목표는?")
    args = parser.parse_args()
    if args.command == "verify":
        from verify_policy_local import main as verify_policy
        verify_policy()
        return
    if args.command == "serve-backend":
        ThreadingHTTPServer(("127.0.0.1",18081), BackendHandler).serve_forever()
        return
    encoder = CpuMiniLM(str(Path(__file__).parent / ".cache"), offline=True)
    if args.command == "setup":
        fixtures = seed()
        print(f"Indexed local policy documents: {index_documents(fixtures, encoder)}")
        return
    plan = SearchPlan(classification="work_related",query=args.question)
    auth = AuthContext(request_id="local-db-demo",user_id="alice",workspace_id="studio-a")
    print(search(auth, plan, encoder).model_dump_json(indent=2))


if __name__ == "__main__":
    main()
