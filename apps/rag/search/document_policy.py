"""Local v1.3 Document policy. Read decisions only; no workflow mutations."""

from datetime import datetime
from pathlib import Path
from typing import Literal

from pydantic import Field, model_validator

from contracts import AuthContext, Contract


class PolicyUser(Contract):
    user_id: str
    name: str
    organization_id: str
    workspace_id: str
    team_id: str
    role: Literal["employee", "lead", "executive", "admin"]
    active: bool = True


class PolicyDocument(Contract):
    document_id: str
    organization_id: str
    workspace_id: str
    title: str
    created_at: str
    updated_at: str
    creator_id: str
    author_ids: list[str]
    reference_ids: list[str] = Field(default_factory=list)
    reviewer_ids: list[str] = Field(default_factory=list)
    # Snapshot needed for cross-team ownership and reassignment.
    team_ids: list[str]
    lead_author_team_ids: list[str] = Field(default_factory=list)
    executive_participated: bool = False
    status: Literal["draft", "submitted", "reviewing", "confirmed", "cancelled", "rejected"]
    first_submitted_at: str | None = None
    # Explicit rank-derived grants retained at cancellation. References are checked live.
    retained_reader_ids: list[str] = Field(default_factory=list)
    report_type: Literal["daily", "weekly", "performance"]
    version: int = Field(ge=1)
    content: str
    absa: bool = False


class PolicyFixture(Contract):
    users: list[PolicyUser]
    documents: list[PolicyDocument]

    @model_validator(mode="after")
    def references(self):
        users={u.user_id:u for u in self.users}
        if len(users)!=len(self.users) or len({d.document_id for d in self.documents})!=len(self.documents):
            raise ValueError("Duplicate IDs")
        for doc in self.documents:
            if not doc.author_ids or not doc.team_ids:
                raise ValueError("Missing authors/teams")
            for uid in {doc.creator_id,*doc.author_ids,*doc.reference_ids,*doc.reviewer_ids,*doc.retained_reader_ids}:
                if uid not in users:
                    raise ValueError("Unknown document relation")
            for stamp in (doc.created_at,doc.updated_at,doc.first_submitted_at):
                if stamp is not None and datetime.fromisoformat(stamp).tzinfo is None:
                    raise ValueError("Timezone required")
        return self


def load_policy_fixture():
    return PolicyFixture.model_validate_json((Path(__file__).parent/"fixtures/document_policy.json").read_text(encoding="utf-8"))


class DocumentPolicy:
    def __init__(self, users, documents):
        self.users={u.user_id:u for u in users}
        self.documents={d.document_id:d for d in documents}

    def user(self, auth: AuthContext):
        user=self.users.get(auth.user_id)
        return user if user and user.active and user.workspace_id==auth.workspace_id else None

    def in_scope(self, auth, doc):
        user=self.user(auth)
        return bool(user and doc.workspace_id==auth.workspace_id and doc.organization_id==user.organization_id)

    def metadata_allowed(self, auth, doc):
        if not self.in_scope(auth,doc):
            return False
        user=self.user(auth)
        if doc.absa:
            return True  # Product read policy only; Omoki ABSA queries stay deferred.
        if user.role=="admin":
            return True
        if user.role=="executive" and not doc.executive_participated:
            return True
        return (user.team_id in doc.team_ids
                or user.user_id in {doc.creator_id,*doc.author_ids,*doc.reference_ids,*doc.reviewer_ids})

    def body_allowed(self, auth, doc):
        if not self.in_scope(auth,doc):
            return False
        user=self.user(auth)
        if doc.absa:
            return True
        if user.role=="admin":
            return False  # v1.3: administrator gets metadata, never implicit content access.
        if user.user_id in {doc.creator_id,*doc.author_ids}:
            return True
        if doc.status=="draft":
            return False
        if doc.status=="rejected":
            return False  # User-approved conservative local rule for v1.3's unresolved rejection case.
        if doc.status=="cancelled":
            return user.user_id in doc.retained_reader_ids or user.user_id in doc.reference_ids
        if user.user_id in doc.reference_ids:
            return True
        if user.role=="lead":
            return user.team_id in doc.team_ids and not doc.lead_author_team_ids and not doc.executive_participated
        if user.role=="executive":
            return bool(doc.lead_author_team_ids) and not doc.executive_participated
        return False

    def can_approve(self, auth, doc):
        # Eligibility helper for local policy tests; Omoki never executes approvals.
        if not self.body_allowed(auth,doc) or doc.status not in ("submitted","reviewing") or doc.absa:
            return False
        user=self.user(auth)
        if user.role=="executive":
            return doc.executive_participated or bool(doc.lead_author_team_ids)
        if user.role!="lead" or user.user_id in {doc.creator_id,*doc.author_ids} or doc.lead_author_team_ids or doc.executive_participated:
            return False
        return user.team_id in doc.team_ids

    def public_metadata(self, doc):
        # Exactly the four fields permitted by policy v1.3. No summary/viewers/status.
        return {"title":doc.title,"created_at":doc.created_at,
                "creator":self.users[doc.creator_id].name,
                "authors":[self.users[uid].name for uid in doc.author_ids]}
