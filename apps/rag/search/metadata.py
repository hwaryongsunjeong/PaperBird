"""Typed local metadata queries; no vectors/LLM and no arbitrary SQL."""

from datetime import date, datetime, timedelta, timezone
from typing import Literal

from pydantic import Field, model_validator

from model_base import Contract

# Modern service timestamps use KST (UTC+9, no DST); works on Windows without tzdata.
KST=timezone(timedelta(hours=9),"Asia/Seoul")


class MetadataQuery(Contract):
    operation: Literal["list", "count", "attributes"] = "list"
    title: str | None = Field(default=None,min_length=1,max_length=200)
    author: str | None = Field(default=None,min_length=1,max_length=80)
    creator: str | None = Field(default=None,min_length=1,max_length=80)
    team: str | None = Field(default=None,min_length=1,max_length=80)
    reviewer_me: bool = False
    report_type: Literal["daily","weekly","performance"] | None = None
    status: Literal["draft","submitted","reviewing","confirmed","cancelled","rejected"] | None = None
    date_field: Literal["created_at","updated_at","first_submitted_at","reporting_period"] | None = None
    relative_period: Literal["today","yesterday","this_week","last_week","this_month"] | None = None
    date_from: str | None = None
    date_to: str | None = None  # End date is exclusive.
    fields: list[Literal["title","created_at","creator","authors"]] = Field(default_factory=list)

    @model_validator(mode="after")
    def dates(self):
        if self.relative_period and (self.date_from or self.date_to):
            raise ValueError("Choose relative or explicit dates")
        if bool(self.date_from)!=bool(self.date_to):
            raise ValueError("Both date endpoints required")
        for value in (self.date_from,self.date_to):
            if value and date.fromisoformat(value).isoformat()!=value:
                raise ValueError("ISO date required")
        if self.date_from and self.date_from>=self.date_to:
            raise ValueError("Reversed date range")
        if bool(self.date_field)!=bool(self.relative_period or self.date_from):
            raise ValueError("Date basis and period required together")
        if len(set(self.fields))!=len(self.fields):
            raise ValueError("Duplicate fields")
        return self


class PublicMetadata(Contract):
    title: str
    created_at: str
    creator: str
    authors: list[str]


class MetadataResult(Contract):
    status: Literal["ok","clarification","unsupported","unauthorized"]
    count: int = Field(default=0,ge=0)
    records: list[PublicMetadata] = Field(default_factory=list)


def date_range(query, now):
    if now.tzinfo is None:raise ValueError("Timezone-aware clock required")
    local=now.astimezone(KST)
    today=local.date()
    if query.date_from:
        return date.fromisoformat(query.date_from),date.fromisoformat(query.date_to)
    period=query.relative_period
    if period=="today":return today,today+timedelta(days=1)
    if period=="yesterday":return today-timedelta(days=1),today
    monday=today-timedelta(days=today.weekday())
    if period=="this_week":return monday,monday+timedelta(days=7)
    if period=="last_week":return monday-timedelta(days=7),monday
    if period=="this_month":
        end=(today.replace(day=28)+timedelta(days=4)).replace(day=1)
        return today.replace(day=1),end
    return None


def lookup_metadata(policy,auth,query,now=None):
    # Imported here: evidence_selection imports contracts, which imports this module.
    from evidence_selection import title_fragment_matches
    user=policy.user(auth)
    if not user:return MetadataResult(status="unauthorized")
    # Policy v1.3 forbids status/team/version/reviewer/summary disclosure through metadata.
    # Filtering by such a field also reveals it, so defer these requests rather than leak it.
    if (query.team or query.reviewer_me or query.status or query.report_type
            or query.date_field in ("updated_at","first_submitted_at","reporting_period")):
        return MetadataResult(status="unsupported")
    def resolve(name):
        if name=="me":return [user.user_id]
        return [u.user_id for u in policy.users.values() if u.workspace_id==auth.workspace_id
                and u.organization_id==user.organization_id and u.name==name]
    authors=resolve(query.author) if query.author else None
    creators=resolve(query.creator) if query.creator else None
    if (authors is not None and len(authors)>1) or (creators is not None and len(creators)>1):
        return MetadataResult(status="clarification")
    bounds=date_range(query,now or datetime.now(KST))
    selected=[]
    for doc in policy.documents.values():
        if not policy.metadata_allowed(auth,doc) or doc.absa:continue
        if query.title and not title_fragment_matches(query.title,doc.title):continue
        if authors is not None and not set(authors).intersection(doc.author_ids):continue
        if creators is not None and doc.creator_id not in creators:continue
        if bounds:
            day=datetime.fromisoformat(doc.created_at).astimezone(KST).date()
            if not bounds[0]<=day<bounds[1]:continue
        selected.append(doc)
    selected.sort(key=lambda d:(d.created_at,d.document_id),reverse=True)
    if len(selected)>100 and query.operation!="count":
        return MetadataResult(status="clarification")  # No silent truncation or false totals.
    if query.operation=="attributes" and len(selected)!=1:
        return MetadataResult(status="clarification") if selected else MetadataResult(status="ok")
    return MetadataResult(status="ok",count=len(selected),records=[] if query.operation=="count" else
                          [PublicMetadata.model_validate(policy.public_metadata(d)) for d in selected])


def format_metadata(result,query):
    if query.operation=="count":return f"조회 가능한 문서는 {result.count}개예요."
    if not result.records:return "조회 가능한 문서 중 조건에 맞는 문서를 찾지 못했어요."
    fields=query.fields or ["title","created_at","creator","authors"]
    labels={"title":"제목","created_at":"생성 시점","creator":"생성자","authors":"작성자"}
    rows=[]
    for record in result.records:
        data=record.model_dump()
        rows.append(" · ".join(f"{labels[k]}: {', '.join(data[k]) if isinstance(data[k],list) else data[k]}" for k in fields))
    return f"조회 가능한 문서 {result.count}개예요.\n"+"\n".join(rows)
