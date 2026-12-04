"""Deterministic output checks. No AI calls; metadata-only denial audits."""

import json
import os
import re
import unicodedata
from datetime import datetime
from pathlib import Path
from typing import Literal

from pydantic import Field

from contracts import AuthContext, Contract, Evidence, FinalResponse
from generation import DraftResult
from responses import ResponseCatalog
from evidence_selection import novel_numbers
from acl_batch import current_states


class OutputPolicy(Contract):
    version: str
    mask_rrn: bool
    mask_cards: bool
    mask_labeled_accounts: bool
    max_output_chars: int = Field(ge=1,le=50000)


class SourceChip(Contract):
    document_id: str
    document_version: int
    chunk_id: str
    title: str


class CheckedResponse(FinalResponse):
    sources: list[SourceChip]
    output_check_pending: Literal[False] = False


def canonical(text):
    # Exact/alphanumeric forms catch case, whitespace, common separator and zero-width splits.
    return "".join(c for c in unicodedata.normalize("NFKC",text).casefold() if c.isalnum())


def luhn(digits):
    total=0
    for i,char in enumerate(reversed(digits)):
        value=int(char)
        if i%2:
            value=value*2
            if value>9:
                value-=9
        total+=value
    return total%10==0


def mask_high_risk(text, policy):
    text=unicodedata.normalize("NFKC",text)
    if policy.mask_rrn:
        def rrn(match):
            digits=re.sub(r"\D","",match.group())
            try:
                century=1900 if digits[6] in "1256" else 2000
                datetime(century+int(digits[:2]),int(digits[2:4]),int(digits[4:6]))
            except ValueError:
                return match.group()
            return "[주민번호 마스킹]"
        text=re.sub(r"(?<!\d)[0-9]{6}[ -]?[1-8][0-9]{6}(?!\d)",rrn,text)
    if policy.mask_cards:
        def card(match):
            digits=re.sub(r"\D","",match.group())
            if 13<=len(digits)<=19 and len(set(digits))>1 and luhn(digits):
                return "[카드번호 마스킹]"
            return match.group()
        text=re.sub(r"(?<![0-9])(?:[0-9]{13,19}|[0-9]{4}(?:[ -][0-9]{4}){2,3}|[0-9]{4}[ -][0-9]{6}[ -][0-9]{5})(?![0-9])",card,text)
    if policy.mask_labeled_accounts:
        def account(match):
            digits=re.sub(r"\D","",match.group(2))
            return match.group(1)+"[계좌번호 마스킹]" if 8<=len(digits)<=16 else match.group()
        text=re.sub(r"((?:계좌(?:번호)?|account(?:\s+number)?)\s*[:：]?\s*)([0-9](?:[0-9 -]*[0-9])?)",account,text,flags=re.IGNORECASE)
    return text


def clean_answer_tone(text):
    """Normalize generated prose before secret detection and PII masking."""
    text=unicodedata.normalize("NFKC",text)
    # Strip emoji presentation/joining characters as well as the supported emoji ranges.
    text=re.sub("[\u2600-\u27bf\U0001f000-\U0001faff\ufe0e\ufe0f\u200d\u20e3]","",text)
    def ending_wave(match):
        before=text[:match.start()]
        after=text[match.end():]
        # Numeric ranges may have units: 10~20, 1월~3월, 10 % ~ 20 %.
        numeric_left=re.search(r"\d[\d,.]*(?:\s*[가-힣A-Za-z%°]+)?\s*$",before)
        numeric_right=re.match(r"\s*[+-]?\d",after)
        if numeric_left and numeric_right:return match.group()
        return "" if not after or re.match(r"[\s.!?。！？…]",after) else match.group()
    text=re.sub(r"[~〜]+",ending_wave,text)
    text=re.sub(r"!{2,}","!",text)
    count=0
    def limit_exclamation(match):
        nonlocal count
        count+=1
        return "!" if count<=2 else ""
    text=re.sub("!",limit_exclamation,text)
    return re.sub(r"[ \t]{2,}"," ",text).strip()


class OutputGuardrail:
    def __init__(self, policy, canaries=(), secrets=(), responses=None):
        self.policy=policy
        self.responses=responses if responses is not None else ResponseCatalog()
        self.tokens=tuple(t for t in (*canaries,*secrets) if t)
        if any(len(canonical(t))<8 for t in self.tokens):
            raise ValueError("Registered tokens must have at least 8 alphanumeric characters")

    @classmethod
    def from_local_config(cls, canaries=()):
        from env_config import load_local_env
        load_local_env()
        policy=OutputPolicy.model_validate_json((Path(__file__).parent/"output_policy.json").read_text(encoding="utf-8"))
        registered=json.loads(os.environ.get("OMOKI_OUTPUT_SECRETS_JSON","[]"))
        if not isinstance(registered,list) or not all(isinstance(t,str) for t in registered):
            raise ValueError("Invalid secret registry")
        return cls(policy,canaries,(*registered,os.environ.get("DEEPSEEK_API_KEY","")))

    def leaked(self,text):
        normalized=canonical(text)
        return any(canonical(token) in normalized for token in self.tokens)

    def sanitize(self,text):
        if not isinstance(text,str) or len(text)>self.policy.max_output_chars:
            raise ValueError("OUTPUT_INVALID")
        if self.leaked(text):
            raise ValueError("SECRET_OR_CANARY_LEAK")
        masked=mask_high_risk(text,self.policy)
        if self.leaked(masked) or mask_high_risk(masked,self.policy)!=masked:
            raise ValueError("OUTPUT_RECHECK_FAILED")
        return masked

    def blocked(self,auth,record,reason):
        try:
            record(auth,"output_blocked",reason)
        except Exception:
            return self.notice(auth,"unavailable")
        return self.notice(auth,"blocked")

    def notice(self,auth,status,small_talk_kind=None):
        status=status if status in ("small_talk","off_topic","no_evidence","blocked","unavailable","unauthorized","service_help","metadata_query","clarification","automation","absa_deferred","action_request","support","crisis","history_query","metadata_restricted","insufficient_evidence") else "unavailable"
        text=self.sanitize(self.responses.select(status,small_talk_kind))
        return CheckedResponse(request_id=auth.request_id,status=status,text=text,cited_chunk_ids=[],sources=[])

    def metadata_response(self,auth,text):
        # Text comes from validated backend projections and deterministic formatting, never an LLM.
        return CheckedResponse(request_id=auth.request_id,status="metadata_query",text=self.sanitize(text),
                               cited_chunk_ids=[],sources=[])

    def finalize(self,auth: AuthContext,draft: DraftResult,allowed: list[Evidence],recheck,record,recheck_many=None):
        if draft.status!="draft" or draft.answer is None:
            return self.notice(auth,draft.status if draft.status in ("no_evidence","insufficient_evidence") else "unavailable")
        try:
            by_id={e.chunk_id:e for e in allowed}
            context=draft.generation_evidence
            context_by_id={e.chunk_id:e for e in context}
            if not context or len(context_by_id)!=len(context) or context_by_id!=by_id:
                return self.blocked(auth,record,"GENERATION_CONTEXT_MISMATCH")
            ids=draft.answer.cited_chunk_ids
            if not ids or len(set(ids))!=len(ids) or len(by_id)!=len(allowed) or not set(ids)<=set(by_id):
                return self.blocked(auth,record,"CITATION_NOT_ALLOWED")
            if {e.chunk_id for e in draft.sources}!=set(ids):
                return self.blocked(auth,record,"SOURCE_MISMATCH")
            for source in draft.sources:
                if source!=by_id[source.chunk_id]:
                    return self.blocked(auth,record,"SOURCE_MISMATCH")
            chips=[]
            for chunk_id in ids:
                source=by_id[chunk_id]
                # IDs must remain exact; maskable or secret IDs are rejected, not mutated.
                for identifier in (source.document_id,source.chunk_id):
                    if self.sanitize(identifier)!=identifier:
                        return self.blocked(auth,record,"SOURCE_IDENTIFIER_INVALID")
                chips.append(SourceChip(document_id=source.document_id,document_version=source.document_version,
                                        chunk_id=source.chunk_id,title=self.sanitize(source.title)))
            # Tone edits can join digit sequences; mask AFTER normalization and tone cleanup.
            text=clean_answer_tone(draft.answer.text)
            if not text:
                return self.blocked(auth,record,"OUTPUT_EMPTY_AFTER_CLEANUP")
            text=self.sanitize(text)
            # A cited document's date or total may sit in another chunk the model also read.
            cited={source.document_id for source in draft.sources}
            if novel_numbers(text,[source for source in context if source.document_id in cited]):
                return self.notice(auth,"insufficient_evidence")
            # Prepare output first; nothing leaves this function before the fresh final gate.
            response=CheckedResponse(request_id=auth.request_id,status="answered",text=text,cited_chunk_ids=ids,sources=chips)
            current_documents=current_states(auth,context,recheck,recheck_many)
            for source in context:
                current=current_documents[source.document_id]
                if not current["allowed"] or current["version"]!=source.document_version or (source.source_hash is not None and current.get("content_hash")!=source.source_hash):
                    return self.blocked(auth,record,"OUTPUT_ACCESS_CHANGED")
            return response
        except Exception:
            return self.blocked(auth,record,"OUTPUT_CHECK_FAILED")
