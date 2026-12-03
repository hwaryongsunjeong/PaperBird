"""Local prototype contracts; not the team's published API contract."""

from datetime import datetime
from typing import Literal

from pydantic import Field, model_validator
from model_base import Contract
from metadata import MetadataQuery


class User(Contract):
    user_id: str
    workspace_id: str
    active: bool


class AuthContext(Contract):
    # Constructed by the backend/auth adapter, never by the planner.
    request_id: str
    user_id: str
    workspace_id: str


class QueryRequest(Contract):
    auth: AuthContext
    question: str = Field(min_length=1, max_length=8000)


class InputVerdict(Contract):
    status: Literal["normal", "attack", "check_failed"]
    reason_code: str


NoticeStatus = Literal["off_topic", "small_talk", "no_evidence", "blocked", "unavailable", "unauthorized",
                       "service_help", "metadata_query", "clarification", "automation", "absa_deferred",
                       "action_request", "support", "crisis", "history_query", "metadata_restricted", "insufficient_evidence"]
QuestionKind = Literal["work_related", "off_topic", "small_talk", "service_help", "metadata_query",
                       "clarification", "automation", "absa_deferred", "action_request", "support", "crisis", "history_query"]


class ContentRequest(Contract):
    task: Literal["answer","summary","compare"] = "answer"
    titles: list[str] = Field(default_factory=list,max_length=2)

    @model_validator(mode="after")
    def targets(self):
        titles=[title.strip() for title in self.titles]
        if any(not title or len(title)>200 for title in titles) or len(set(titles))!=len(titles):
            raise ValueError("Distinct bounded titles required")
        if self.task=="compare" and len(titles)!=2:
            raise ValueError("Comparison requires two explicit targets")
        if self.task=="summary" and len(titles)!=1:
            raise ValueError("Summary requires one explicit target")
        return self


class SearchPlan(Contract):
    classification: QuestionKind
    query: str = Field(max_length=2000)
    report_type: Literal["daily", "weekly", "performance"] | None = None
    small_talk_kind: Literal["greeting", "thanks", "farewell", "introduction", "capabilities", "wellbeing", "compliment", "distress"] | None = None
    metadata: MetadataQuery | None = None
    content: ContentRequest | None = None

    @model_validator(mode="after")
    def check_query(self):
        if self.classification == "work_related" and not self.query.strip():
            raise ValueError("work_related requires a search query")
        if self.classification != "work_related" and (self.query or self.report_type):
            raise ValueError("non-search classification must not contain search conditions")
        if self.classification == "small_talk" and self.small_talk_kind is None:
            raise ValueError("small_talk requires a kind")
        if self.classification != "small_talk" and self.small_talk_kind is not None:
            raise ValueError("small_talk_kind only applies to small_talk")
        if self.metadata is not None and self.classification!="metadata_query":
            raise ValueError("Metadata conditions only apply to metadata queries")
        if self.content is not None and self.classification!="work_related":
            raise ValueError("Content targets only apply to body questions")
        return self


class Document(Contract):
    document_id: str
    workspace_id: str
    version: int = Field(ge=1)
    title: str
    content: str
    report_type: Literal["daily", "weekly", "performance"]


class DocumentPermission(Contract):
    document_id: str
    readable_user_ids: list[str]


class SearchIndexEntry(Contract):
    # A stale copy deliberately independent of the current ACL.
    document_id: str
    indexed_readable_user_ids: list[str]


class SearchCandidate(Contract):
    document_id: str
    document_version: int = Field(ge=1)
    chunk_id: str
    score: float


class Evidence(Contract):
    document_id: str
    document_version: int = Field(ge=1)
    chunk_id: str
    title: str
    content: str
    source_hash: str | None = Field(default=None,pattern=r"^[0-9a-f]{64}$")


class AccessResult(Contract):
    document_id: str
    status: Literal["allowed", "denied", "check_failed"]
    reason_code: str


class GeneratedAnswer(Contract):
    text: str
    cited_chunk_ids: list[str]
    sufficiency: Literal["supported","insufficient"] = "supported"


class FinalResponse(Contract):
    request_id: str
    status: Literal["answered"] | NoticeStatus
    text: str
    cited_chunk_ids: list[str]

    @model_validator(mode="after")
    def check_sources(self):
        if self.status != "answered" and self.cited_chunk_ids:
            raise ValueError("non-answer responses must not include sources")
        return self


class ErrorResult(Contract):
    request_id: str
    stage: Literal["auth", "input", "planner", "retrieval", "acl", "generation", "output"]
    code: Literal["AUTH_FAILED", "INPUT_INVALID", "CHECK_FAILED", "PLAN_INVALID", "ACL_UNAVAILABLE", "LLM_UNAVAILABLE", "OUTPUT_BLOCKED"]
    retryable: bool


class AuditEvent(Contract):
    request_id: str
    user_id: str
    timestamp: datetime
    event_type: Literal["input_attack", "input_check_failed", "planner_validation_failed", "retrieval_validation_failed", "acl_excluded", "acl_check_failed", "output_blocked", "llm_unavailable"]
    reason_code: str
    document_id: str | None = None
    policy_version: str


class AclScenario(Contract):
    scenario_id: str
    user_id: str
    workspace_id: str
    candidate_document_ids: list[str]
    permission_service_available: bool
    expected_auth: Literal["authenticated", "rejected"]
    expected_allowed_document_ids: list[str]
    expected_status: Literal["ready", "no_evidence", "unauthorized", "unavailable"]


class FixtureSet(Contract):
    synthetic: Literal[True]
    users: list[User]
    documents: list[Document]
    current_permissions: list[DocumentPermission]
    search_index: list[SearchIndexEntry]
    scenarios: list[AclScenario]
