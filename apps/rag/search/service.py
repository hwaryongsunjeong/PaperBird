"""Reusable trusted-backend entry point, returning only output-checked responses."""

from contracts import AuthContext
from generation import create_draft
from parallel_entry import check_and_plan
from input_guardrail import check_and_continue
from planner import plan_after_auth
from output_guardrail import CheckedResponse
from metadata import MetadataResult, format_metadata


class OmokiService:
    def __init__(self, guard, planner, generator_factory, output_factory,
                 authorize, retrieve, recheck, record, notify, metadata_lookup=None,
                 experimental_parallel=False,recheck_many=None):
        self.guard=guard
        self.planner=planner
        self.generator_factory=generator_factory
        self.output_factory=output_factory
        self.authorize=authorize
        self.retrieve=retrieve
        self.recheck=recheck
        self.record=record
        self.notify=notify
        self.metadata_lookup=metadata_lookup
        self.experimental_parallel=experimental_parallel
        self.recheck_many=recheck_many

    def query(self, auth: AuthContext, question: str) -> CheckedResponse:
        # No history/evidence input: every query retrieves and rechecks its own context.
        # auth must come from a trusted backend, not public user JSON.
        try:
            if self.experimental_parallel:
                result=check_and_plan(auth,question,self.guard,self.planner,self.authorize,
                                      self.retrieve,self.record,self.notify)
            else:
                result=check_and_continue(auth,question,self.guard,self.authorize,self.record,self.notify,
                    lambda:plan_after_auth(auth,question,self.planner,self.authorize,self.retrieve,self.record))
            if result.status=="metadata_query" and self.metadata_lookup is not None:
                output=self.output_factory([])
                query=result.plan.metadata
                if query is None:
                    return output.notice(auth,"clarification")
                lookup=MetadataResult.model_validate(self.metadata_lookup(auth,query))
                if lookup.status!="ok":
                    status={"unsupported":"metadata_restricted","clarification":"clarification","unauthorized":"unauthorized"}[lookup.status]
                    return output.notice(auth,status)
                return output.metadata_response(auth,format_metadata(lookup,query))
            if result.status!="ready":
                kind=result.plan.small_talk_kind if getattr(result,"plan",None) is not None else None
                return self.output_factory([]).notice(auth,result.status,kind)
            generator=self.generator_factory()  # Per-request canary.
            output=self.output_factory([generator.canary])
            draft=create_draft(auth,question,result,generator,self.recheck,self.record,recheck_many=self.recheck_many)
            return output.finalize(auth,draft,result.evidence,self.recheck,self.record,recheck_many=self.recheck_many)
        except Exception:
            try:
                self.record(auth,"output_blocked","PIPELINE_FAILED")
            except Exception:
                pass
            # No unvalidated upstream message, draft or source survives a failure.
            try:
                return self.output_factory([]).notice(auth,"unavailable")
            except Exception:
                text=""  # Broken output/response configuration: return no unvalidated text.
            return CheckedResponse(request_id=auth.request_id,status="unavailable",
                                   text=text,cited_chunk_ids=[],sources=[])
