"""Local CPU retrieval and server-side ACL. No LLM or HTTP endpoints."""

from datetime import datetime, timezone
from typing import Literal, Protocol

import numpy as np
import re
from pydantic import Field

from contracts import (
    AccessResult, AuditEvent, AuthContext, Contract, Evidence, FixtureSet,
    SearchCandidate, SearchPlan,
)
from evidence_selection import select_topic_evidence, select_named_content

MODEL = "sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2"


class Encoder(Protocol):
    def encode(self, texts: list[str]) -> np.ndarray: ...


class CpuMiniLM:
    def __init__(self, cache_dir: str, offline: bool = False):
        from fastembed import TextEmbedding

        self.model = TextEmbedding(
            model_name=MODEL, cache_dir=cache_dir,
            providers=["CPUExecutionProvider"], local_files_only=offline,
        )

    def encode(self, texts: list[str]) -> np.ndarray:
        return np.asarray(list(self.model.embed(texts)), dtype=np.float32)


def chunk_text(text: str, size: int = 240, overlap: int = 40) -> list[str]:
    # Prefer paragraph/sentence boundaries, retaining hard bounds and character overlap.
    if size <= 0 or overlap < 0 or overlap >= size:
        raise ValueError("Invalid chunk size/overlap")
    chunks = []
    start = 0
    while start < len(text):
        end=min(start+size,len(text))
        if end<len(text):
            breaks=[m.end() for m in re.finditer(r"\n|[.!?。]\s+",text[start:end])
                    if m.end()>=size//2 and m.end()>overlap]
            if breaks:end=start+breaks[-1]
        chunks.append(text[start:end])
        if end>=len(text):
            break
        start=end-overlap
    return chunks


class LocalPermissionStore:
    """Synthetic current ACL; replace with Document API for team integration."""

    def __init__(self, fixtures: FixtureSet):
        self.users = {u.user_id: u for u in fixtures.users}
        self.documents = {d.document_id: d for d in fixtures.documents}
        self.permissions = {p.document_id: set(p.readable_user_ids) for p in fixtures.current_permissions}
        self.available = True

    def authenticated(self, auth: AuthContext) -> bool:
        user = self.users.get(auth.user_id)
        return bool(user and user.active and user.workspace_id == auth.workspace_id)

    def check(self, auth: AuthContext, document_id: str) -> AccessResult:
        if not self.available:
            return AccessResult(document_id=document_id, status="check_failed", reason_code="ACL_UNAVAILABLE")
        doc = self.documents.get(document_id)
        allowed = (
            self.authenticated(auth) and doc is not None
            and doc.workspace_id == auth.workspace_id
            and auth.user_id in self.permissions.get(document_id, set())
        )
        return AccessResult(document_id=document_id, status="allowed" if allowed else "denied", reason_code="ALLOWED" if allowed else "ACCESS_DENIED")


class RetrievalResult(Contract):
    status: Literal["ready", "no_evidence", "off_topic", "small_talk", "unauthorized", "unavailable", "clarification", "insufficient_evidence"]
    evidence: list[Evidence] = Field(default_factory=list)


class LocalIndex:
    def __init__(self, fixtures: FixtureSet, encoder: Encoder):
        self.encoder = encoder
        self.documents = {d.document_id: d for d in fixtures.documents}
        self.index_acl = {e.document_id: set(e.indexed_readable_user_ids) for e in fixtures.search_index}
        self.chunks: dict[str, Evidence] = {}
        for doc in fixtures.documents:
            for number, content in enumerate(chunk_text(doc.content)):
                chunk_id = f"{doc.document_id}:v{doc.version}:{number}"
                self.chunks[chunk_id] = Evidence(
                    document_id=doc.document_id, document_version=doc.version,
                    chunk_id=chunk_id, title=doc.title, content=content,
                )
        self.ids = list(self.chunks)
        self.vectors = self._normalize(encoder.encode([self.chunks[k].content for k in self.ids]))
        if len(self.vectors) != len(self.ids):
            raise ValueError("Embedding count mismatch")

    @staticmethod
    def _normalize(vectors: np.ndarray) -> np.ndarray:
        array = np.asarray(vectors, dtype=np.float32)
        if array.ndim != 2 or not np.isfinite(array).all():
            raise ValueError("Invalid embedding")
        norms = np.linalg.norm(array, axis=1, keepdims=True)
        if (norms == 0).any():
            raise ValueError("Zero embedding")
        return array / norms

    def search(self, auth: AuthContext, plan: SearchPlan, limit: int = 5) -> list[SearchCandidate]:
        if not 1 <= limit <= 20:
            raise ValueError("Invalid result limit")
        if plan.classification != "work_related":
            return []
        # Filter by server-owned workspace and indexed ACL before choosing top-k.
        eligible = [
            i for i, key in enumerate(self.ids)
            if self.documents[self.chunks[key].document_id].workspace_id == auth.workspace_id
            and auth.user_id in self.index_acl.get(self.chunks[key].document_id, set())
            and (plan.report_type is None or self.documents[self.chunks[key].document_id].report_type == plan.report_type)
        ]
        if not eligible:
            return []
        query = self._normalize(self.encoder.encode([plan.query]))
        if len(query) != 1 or query.shape[1] != self.vectors.shape[1]:
            raise ValueError("Query embedding mismatch")
        scores = self.vectors[eligible] @ query[0]
        order = np.argsort(-scores, kind="stable")[:limit]
        return [SearchCandidate(
            document_id=self.chunks[self.ids[eligible[j]]].document_id,
            document_version=self.chunks[self.ids[eligible[j]]].document_version,
            chunk_id=self.ids[eligible[j]], score=float(scores[j]),
        ) for j in order]


class RetrievalService:
    def __init__(self, index: LocalIndex, permissions: LocalPermissionStore):
        self.index = index
        self.permissions = permissions
        self.audit: list[AuditEvent] = []

    def _record(self, auth: AuthContext, event_type: str, reason: str, doc_id: str | None = None):
        self.audit.append(AuditEvent(
            request_id=auth.request_id, user_id=auth.user_id,
            timestamp=datetime.now(timezone.utc), event_type=event_type,
            reason_code=reason, document_id=doc_id, policy_version="local-acl-v1",
        ))

    def retrieve(self, auth: AuthContext, plan: SearchPlan) -> RetrievalResult:
        if not self.permissions.authenticated(auth):
            return RetrievalResult(status="unauthorized")
        if plan.classification != "work_related":
            return RetrievalResult(status=plan.classification)
        if not self.permissions.available:
            self._record(auth, "acl_check_failed", "ACL_UNAVAILABLE")
            return RetrievalResult(status="unavailable")
        try:
            if plan.content and plan.content.titles:
                visible=[]
                for doc in self.permissions.documents.values():
                    access=self.permissions.check(auth,doc.document_id)
                    if access.status=="check_failed":raise ValueError("ACL unavailable")
                    if access.status=="allowed" and (plan.report_type is None or doc.report_type==plan.report_type):visible.append(doc)
                named=select_named_content(visible,plan.content)
                # Legacy memory ACL adapters have no fingerprint field; runtime HTTP does.
                return RetrievalResult(status=named.status,evidence=[e.model_copy(update={"source_hash":None}) for e in named.evidence])
            candidates = self.index.search(auth, plan)
        except Exception:
            self._record(auth, "retrieval_validation_failed", "SEARCH_FAILED")
            return RetrievalResult(status="unavailable")
        result=self.select_evidence(auth, candidates)
        if result.status!="ready":return result
        scores={c.chunk_id:c.score for c in candidates}
        selected=select_topic_evidence([(e,scores[e.chunk_id]) for e in result.evidence],plan.query)
        return RetrievalResult(status="ready" if selected else "no_evidence",evidence=selected)

    def select_evidence(self, auth: AuthContext, candidates: list[SearchCandidate]) -> RetrievalResult:
        # Internal boundary used by offline tests, not exposed as a bypass API.
        if not self.permissions.authenticated(auth):
            return RetrievalResult(status="unauthorized")
        if not self.permissions.available:
            self._record(auth, "acl_check_failed", "ACL_UNAVAILABLE")
            return RetrievalResult(status="unavailable")
        evidence = []
        seen = set()
        for candidate in candidates:
            access = self.permissions.check(auth, candidate.document_id)
            if access.status == "check_failed":
                self._record(auth, "acl_check_failed", access.reason_code, candidate.document_id)
                return RetrievalResult(status="unavailable")  # Discard partial evidence.
            if access.status == "denied":
                self._record(auth, "acl_excluded", access.reason_code, candidate.document_id)
                continue
            chunk = self.index.chunks.get(candidate.chunk_id)
            current = self.permissions.documents.get(candidate.document_id)
            if (
                chunk is None or current is None
                or chunk.document_id != candidate.document_id
                or chunk.document_version != candidate.document_version
                or current.version != candidate.document_version
            ):
                self._record(auth, "retrieval_validation_failed", "INVALID_OR_STALE_CHUNK", candidate.document_id)
                return RetrievalResult(status="unavailable")
            if chunk.chunk_id not in seen:
                evidence.append(chunk.model_copy(deep=True))
                seen.add(chunk.chunk_id)
        return RetrievalResult(status="ready" if evidence else "no_evidence", evidence=evidence)
