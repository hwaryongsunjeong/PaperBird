"""Bounded, deterministic selection shared by memory and Qdrant retrieval."""

import math
import re
import unicodedata
import hashlib

from contracts import Contract, Evidence
from pydantic import Field, model_validator
from typing import Literal

MAX_CONTEXT_CHARS=6000
MAX_CONTEXT_CHUNKS=32
RETRIEVAL_PROFILE="paragraph-minilm-v2"


def body_hash(content):
    return hashlib.sha256(content.encode("utf-8")).hexdigest()


class ContentResult(Contract):
    status: Literal["ready","no_evidence","clarification","insufficient_evidence","unauthorized"]
    evidence: list[Evidence] = Field(default_factory=list)

    @model_validator(mode="after")
    def consistent(self):
        if self.status!="ready" and self.evidence:raise ValueError("Non-ready result must not contain body")
        if self.status=="ready":
            if not self.evidence or len({e.chunk_id for e in self.evidence})!=len(self.evidence):
                raise ValueError("Nonempty unique chunks required")
            versions={}
            for e in self.evidence:
                if e.source_hash is None:raise ValueError("Current body fingerprint required")
                key=(e.document_version,e.source_hash)
                if e.document_id in versions and versions[e.document_id]!=key:raise ValueError("Mixed snapshots")
                versions[e.document_id]=key
        return self


def normalized_title(title):
    return " ".join(unicodedata.normalize("NFKC",title).casefold().split())


def check_complete_targets(evidence, request):
    if not request or not request.titles:return bool(evidence)
    docs={}
    for chunk in evidence:
        docs.setdefault(chunk.document_id,chunk.title)
    selected=[]
    for title in request.titles:
        wanted=normalized_title(title)
        exact=[did for did,name in docs.items() if normalized_title(name)==wanted]
        matches=exact or [did for did,name in docs.items() if wanted in normalized_title(name)]
        if len(matches)!=1:return False
        selected.append(matches[0])
    return len(set(selected))==len(selected) and set(selected)==set(docs)


def select_named_content(visible,request):
    from retrieval import chunk_text
    selected=[]
    for title in request.titles:
        target=normalized_title(title)
        exact=[d for d in visible if normalized_title(d.title)==target]
        matches=exact or [d for d in visible if target in normalized_title(d.title)]
        if not matches:return ContentResult(status="no_evidence")
        if len(matches)!=1:return ContentResult(status="clarification")
        selected.append(matches[0])
    if not selected or len({d.document_id for d in selected})!=len(selected):return ContentResult(status="clarification")
    if sum(len(d.content) for d in selected)>MAX_CONTEXT_CHARS:
        return ContentResult(status="insufficient_evidence")
    evidence=[]
    for doc in selected:
        chunks=chunk_text(doc.content)
        if not chunks or not doc.content.strip():return ContentResult(status="insufficient_evidence")
        evidence.extend(Evidence(document_id=doc.document_id,document_version=doc.version,
                         chunk_id=f"{doc.document_id}:v{doc.version}:{i}",title=doc.title,content=content,
                         source_hash=body_hash(doc.content)) for i,content in enumerate(chunks))
    if len(evidence)>MAX_CONTEXT_CHUNKS or sum(len(e.content) for e in evidence)>MAX_CONTEXT_CHARS:
        return ContentResult(status="insufficient_evidence")
    return ContentResult(status="ready",evidence=evidence)


def select_topic_evidence(scored,query):
    """Conservative local thresholds, not calibrated production relevance probabilities."""
    terms=set(re.findall(r"[가-힣A-Za-z0-9]{2,}",query.casefold()))
    terms-={"보고서","문서","내용","알려줘","찾아줘","무엇","뭐야","이번","지난","설명해줘"}
    ranked=[]
    for chunk,score in scored:
        if not math.isfinite(score):raise ValueError("Nonfinite score")
        text=(chunk.title+" "+chunk.content).casefold()
        overlap=sum(term in text for term in terms)
        # A lexical match helps Korean domain terms; strong semantic matches can stand alone.
        if score<0.70 and not (score>=0.38 and overlap):continue
        ranked.append((score+min(overlap,3)*0.04,chunk))
    ranked.sort(key=lambda item:(-item[0],item[1].document_id,item[1].chunk_id))
    selected=[];seen=set();per_doc={};used=0
    for _,chunk in ranked:
        if chunk.chunk_id in seen or not chunk.content.strip():continue
        if per_doc.get(chunk.document_id,0)>=3:continue
        if any(e.document_id==chunk.document_id and e.content==chunk.content for e in selected):continue
        if used+len(chunk.content)>MAX_CONTEXT_CHARS:continue
        selected.append(chunk);seen.add(chunk.chunk_id)
        per_doc[chunk.document_id]=per_doc.get(chunk.document_id,0)+1
        used+=len(chunk.content)
        if len(selected)>=8:break
    return selected


def novel_numbers(text,evidence):
    # Reject unsupported numeric literals, not a proof of semantic faithfulness.
    # Numeric list bullets are formatting, not claims.
    text=re.sub(r"(?m)^\s*\d+[.)]\s+","",text)
    count=len({e.document_id for e in evidence})
    # Permit the verified document count only as a document count, not as a new KPI.
    text=re.sub(rf"(?:문서|보고서)\s*{count}\s*(?:개|건|편)|{count}\s*(?:개|건|편)의?\s*(?:문서|보고서)","",text)
    numbers=lambda value:set(re.findall(r"\d+(?:[,.]\d+)*",value))
    allowed=numbers(" ".join(e.title+" "+e.content for e in evidence))
    return numbers(text)-allowed
