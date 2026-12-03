"""Editable server-side fixed text. Never ask the model to write a notice."""

import secrets
from pathlib import Path

from pydantic import Field, field_validator

from contracts import Contract


class ResponseTexts(Contract):
    greetings: list[str] = Field(min_length=3,max_length=3)
    thanks_farewell: str
    off_topic: str
    no_evidence: str
    blocked: str
    unavailable: str
    unauthorized: str
    service_help: str
    metadata_query: str
    clarification: str
    automation: str
    absa_deferred: str
    action_request: str
    support: str
    crisis: str
    history_query: str
    metadata_restricted: str
    insufficient_evidence: str
    introduction: str
    capabilities: str
    wellbeing: str
    compliment: str
    distress: str

    @field_validator("greetings")
    @classmethod
    def check_greetings(cls,values):
        if len(set(values))!=3 or any(not value.strip() or len(value)>12000 for value in values):
            raise ValueError("Three distinct nonempty greetings required")
        return values

    @field_validator("thanks_farewell","off_topic","no_evidence","blocked","unavailable","unauthorized","service_help","metadata_query","clarification","automation","absa_deferred","action_request","support","crisis","history_query","metadata_restricted","insufficient_evidence","introduction","capabilities","wellbeing","compliment","distress")
    @classmethod
    def check_text(cls,value):
        if not value.strip() or len(value)>12000:
            raise ValueError("Nonempty bounded response required")
        return value


class ResponseCatalog:
    def __init__(self,path=None):
        self.path=Path(path) if path is not None else Path(__file__).parent/"responses.json"

    def load(self):
        # Reload for each selection: valid text edits take effect without code changes.
        return ResponseTexts.model_validate_json(self.path.read_text(encoding="utf-8-sig"))

    def select(self,status,small_talk_kind=None):
        data=self.load()
        if status=="small_talk":
            if small_talk_kind=="greeting":
                return secrets.choice(data.greetings)
            if small_talk_kind in ("thanks","farewell"):
                return data.thanks_farewell
            if small_talk_kind in ("introduction","capabilities","wellbeing","compliment","distress"):
                return getattr(data,small_talk_kind)
            raise ValueError("Unknown small-talk kind")
        if status not in ("off_topic","no_evidence","blocked","unavailable","unauthorized","service_help","metadata_query","clarification","automation","absa_deferred","action_request","support","crisis","history_query","metadata_restricted","insufficient_evidence"):
            status="unavailable"
        return getattr(data,status)

    def all_texts(self):
        data=self.load()
        return [text for value in data.model_dump().values() for text in (value if isinstance(value,list) else [value])]


def response_text(status,small_talk_kind=None):
    return ResponseCatalog().select(status,small_talk_kind)
