import json
import unittest

from contracts import Evidence
from planner import PlannerFailure, repair_metadata_route, repair_split_title, validate_plan


def plan(task,titles):
    return json.dumps({"classification":"work_related","query":"요약","report_type":None,"small_talk_kind":None,
                       "metadata":None,"content":{"task":task,"titles":titles}},ensure_ascii=False)


class SplitTitleTests(unittest.TestCase):
    def test_single_title_containing_and_is_rejoined_from_the_question(self):
        fixed=validate_plan(repair_split_title(plan("summary",["채용 일정","교육 계획 보고"]),"채용 일정과 교육 계획 보고 요약해 줘"))
        self.assertEqual(fixed.content.titles,["채용 일정과 교육 계획 보고"])

    def test_two_complete_reports_ask_for_clarification(self):
        fixed=validate_plan(repair_split_title(plan("summary",["채용 보고","교육 보고"]),"채용 보고와 교육 보고 요약해 줘"))
        self.assertEqual(fixed.classification,"clarification")

    def test_other_plans_are_unchanged(self):
        for raw,question in ((plan("compare",["채용 보고","교육 보고"]),"채용 보고와 교육 보고 비교"),
                             (plan("summary",["채용 보고"]),"채용 보고 요약"),
                             (plan("summary",["없는","제목"]),"채용 보고 요약"),("not json","질문"),("[]","질문")):
            self.assertEqual(repair_split_title(raw,question),raw)


class MetadataRouteTests(unittest.TestCase):
    def raw(self,**changes):
        return json.dumps({"classification":"work_related","query":"내가 작성한 문서","report_type":None,"small_talk_kind":None,
                           "metadata":{"operation":"list","author":"me"},"content":None,**changes},ensure_ascii=False)

    def test_list_conditions_select_the_metadata_route(self):
        fixed=validate_plan(repair_metadata_route(self.raw()))
        self.assertEqual((fixed.classification,fixed.query,fixed.metadata.author),("metadata_query","","me"))

    def test_duplicate_type_is_accepted_but_a_missing_filter_is_never_dropped(self):
        same=self.raw(classification="metadata_query",query="",report_type="weekly",metadata={"operation":"list","report_type":"weekly"})
        self.assertEqual(validate_plan(repair_metadata_route(same)).metadata.report_type,"weekly")
        with self.assertRaises(PlannerFailure):validate_plan(repair_metadata_route(self.raw(report_type="weekly")))

    def test_other_routes_and_body_targets_are_unchanged(self):
        for raw in (self.raw(classification="action_request"),self.raw(content={"task":"answer","titles":[]}),self.raw(metadata=None),"x"):
            self.assertEqual(repair_metadata_route(raw),raw)


class CitedDocumentNumberTests(unittest.TestCase):
    """Runs the real output guard: numbers from the cited document's other chunks are supported."""
    def finalize(self,text,other_document="a"):
        from unittest.mock import Mock
        from contracts import AuthContext, GeneratedAnswer
        from generation import DraftResult
        from output_guardrail import OutputGuardrail, OutputPolicy
        head=Evidence(document_id=other_document,document_version=1,chunk_id=f"{other_document}:v1:0",title="장애 보고",content="11월 30일 장애가 발생했다.")
        cause=Evidence(document_id="a",document_version=1,chunk_id="a:v1:1",title="장애 보고",content="확인이 5초를 넘으면 끊긴다.")
        draft=DraftResult(status="draft",answer=GeneratedAnswer(text=text,cited_chunk_ids=[cause.chunk_id]),sources=[cause],generation_evidence=[head,cause],message="")
        guard=OutputGuardrail(OutputPolicy(version="test",mask_rrn=True,mask_cards=True,mask_labeled_accounts=True,max_output_chars=12000))
        auth=AuthContext(request_id="n",user_id="alice",workspace_id="studio-a")
        return guard.finalize(auth,draft,[head,cause],lambda *a:{"allowed":True,"version":1,"content_hash":None},Mock()).status

    def test_number_in_same_cited_document_is_supported(self):
        self.assertEqual(self.finalize("11월 30일 장애는 5초 제한 때문이에요."),"answered")

    def test_invented_number_and_uncited_document_number_are_still_rejected(self):
        self.assertEqual(self.finalize("장애는 7초 제한 때문이에요."),"insufficient_evidence")
        self.assertEqual(self.finalize("11월 30일 장애는 5초 제한 때문이에요.","b"),"insufficient_evidence")


if __name__=="__main__":
    unittest.main()
