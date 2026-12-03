"""Strict batch ACL contracts and request-local state collection."""

from typing import Annotated

from pydantic import Field, model_validator

from model_base import Contract

DocumentID=Annotated[str,Field(min_length=1,max_length=80)]


class BatchCheckRequest(Contract):
    document_ids: list[DocumentID] = Field(max_length=128)

    @model_validator(mode="after")
    def ids(self):
        if any(uid.strip()!=uid or any(ord(c)<32 for c in uid) for uid in self.document_ids):
            raise ValueError("Invalid document ID")
        self.document_ids=list(dict.fromkeys(self.document_ids))
        return self


class AccessSnapshot(Contract):
    allowed: bool
    version: int | None = Field(default=None,ge=1)
    content_hash: str | None = Field(default=None,pattern=r"^[0-9a-f]{64}$")

    @model_validator(mode="after")
    def state(self):
        if self.allowed and (self.version is None or self.content_hash is None):
            raise ValueError("Allowed state needs current version and hash")
        if not self.allowed and (self.version is not None or self.content_hash is not None):
            raise ValueError("Denied state must not expose document attributes")
        return self


class BatchCheckResponse(Contract):
    results: dict[str,AccessSnapshot]


def validate_batch(data,document_ids):
    response=BatchCheckResponse.model_validate(data)
    if set(response.results)!=set(document_ids):
        raise ValueError("Missing or unexpected ACL results")
    return {uid:state.model_dump() for uid,state in response.results.items()}


def current_states(auth,evidence,recheck,recheck_many=None):
    ids=BatchCheckRequest(document_ids=[e.document_id for e in evidence]).document_ids
    if not ids:return {}
    if recheck_many is not None:
        return validate_batch({"results":recheck_many(auth,ids)},ids)
    # Compatibility for old in-memory unit adapters only; runtime always supplies recheck_many.
    return {uid:recheck(auth,uid) for uid in ids}
