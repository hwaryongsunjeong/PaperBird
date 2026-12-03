"""Current, complete body snapshots for explicitly named documents only."""

from evidence_selection import ContentResult, select_named_content


def read_named_content(policy,auth,request,report_type=None):
    if not policy.user(auth):return ContentResult(status="unauthorized")
    if not request.titles:return ContentResult(status="clarification")
    visible=[d for d in policy.documents.values() if not d.absa and policy.body_allowed(auth,d)
             and (report_type is None or d.report_type==report_type)]
    return select_named_content(visible,request)
