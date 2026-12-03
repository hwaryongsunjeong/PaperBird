"""Authentication -> concurrent input/Planner calls -> joined, fail-closed gate."""

from concurrent.futures import ThreadPoolExecutor

from contracts import InputVerdict, SearchPlan
from input_guardrail import GuardedResult, handle_input_verdict
from planner import PlannerFailure, execute_plan
from responses import response_text


def check_and_plan(auth,question,guard,planner,authorize,retrieve,record,notify):
    def stopped(status):
        return GuardedResult(status=status,message=response_text(status))

    # No paid call, even speculative, until the backend identity check succeeds.
    try:
        if not authorize(auth):return stopped("unauthorized")
    except Exception:
        return stopped("unavailable")

    # Cheap input limits stay ahead of BOTH model calls.
    if not isinstance(question,str) or not question.strip() or len(question)>8000:
        verdict=InputVerdict(status="check_failed",reason_code="INPUT_INVALID")
        return handle_input_verdict(auth,verdict,record,notify)

    # Workers do not receive retrieval/generation callbacks or prior conversation context.
    # Join before returning, even on rejection: cancellation cannot stop in-flight HTTP safely.
    with ThreadPoolExecutor(max_workers=2,thread_name_prefix="omoki-entry") as pool:
        input_future=pool.submit(guard.check,question)
        plan_future=pool.submit(planner.plan,question)
        try:
            verdict=InputVerdict.model_validate(input_future.result())
        except Exception:
            verdict=InputVerdict(status="check_failed",reason_code="INPUT_CHECK_FAILED")
        try:
            plan=SearchPlan.model_validate(plan_future.result())
            failure=None
        except PlannerFailure as error:
            plan=None
            failure=error.code
        except Exception:
            plan=None
            failure="PLAN_INVALID"

    # Input rejection wins over a successful OR failed speculative Planner result.
    rejected=handle_input_verdict(auth,verdict,record,notify)
    if rejected is not None:return rejected
    if failure is not None:
        event="planner_validation_failed" if failure in ("PLAN_INVALID","QUESTION_INVALID") else "llm_unavailable"
        try:
            record(auth,event,failure)
        except Exception:
            pass  # Failure stays closed even if the audit adapter is unavailable.
        return stopped("unavailable")
    # Dispatch after both checks; each data route enforces its own current identity/permissions.
    return execute_plan(auth,plan,authorize,retrieve)
