import io
import json
import unittest
from contextlib import contextmanager
from unittest.mock import Mock, patch

import httpx

from acl_batch import current_states, validate_batch
from backend_client import BackendClient
from contracts import AuthContext, Evidence, GeneratedAnswer
from document_policy import load_policy_fixture
from evidence_selection import body_hash
from generation import DraftResult, create_draft
from output_guardrail import OutputGuardrail, OutputPolicy
from planner import PlannedSearchResult


class BatchACLTests(unittest.TestCase):
    def setUp(self):
        self.auth=AuthContext(request_id="batch",user_id="alice",workspace_id="studio-a")
        self.hash=body_hash("content")
        self.state={"allowed":True,"version":1,"content_hash":self.hash}
        self.a=Evidence(document_id="a",document_version=1,chunk_id="a:v1:0",title="A",content="내용",source_hash=self.hash)
        self.a2=self.a.model_copy(update={"chunk_id":"a:v1:1"})
        self.b=self.a.model_copy(update={"document_id":"b","chunk_id":"b:v1:0","title":"B"})

    def test_http_batch_is_one_call_and_deduplicates(self):
        calls=[]
        def handle(request):
            calls.append(request)
            self.assertEqual(request.url.path,"/document/check-many")
            self.assertEqual(json.loads(request.content)["document_ids"],["a","b"])
            return httpx.Response(200,json={"results":{"a":self.state,"b":self.state}})
        client=BackendClient(transport=httpx.MockTransport(handle))
        result=client.recheck_many(self.auth,["a","a","b"])
        self.assertEqual(set(result),{"a","b"})
        self.assertEqual(len(calls),1)
        self.assertEqual(client.recheck_many(self.auth,[]),{})
        self.assertEqual(len(calls),1)

    def test_incomplete_extra_or_invalid_snapshot_fails_whole_batch(self):
        cases=[{"results":{"a":self.state}}, {"results":{"a":self.state,"b":self.state,"extra":self.state}},
               {"results":{"a":self.state,"b":{**self.state,"allowed":"true"}}},
               {"results":{"a":self.state,"b":{**self.state,"content_hash":None}}},
               {"results":{"a":self.state,"b":{**self.state,"version":True}}},
               {"results":{"a":self.state,"b":{"allowed":False,"version":1}}}]
        for data in cases:
            with self.subTest(data=data),self.assertRaises(ValueError):validate_batch(data,["a","b"])

    def test_generation_has_no_b1_or_single_calls(self):
        checks=Mock(return_value={"a":self.state,"b":self.state})
        single=Mock(side_effect=AssertionError("No individual recheck"))
        generator=Mock()
        generator.generate.return_value=GeneratedAnswer(text="내용을 확인했어요.",cited_chunk_ids=[self.a.chunk_id,self.b.chunk_id])
        result=PlannedSearchResult(status="ready",evidence=[self.a,self.a2,self.b],message="found")
        draft=create_draft(self.auth,"질문",result,generator,single,Mock(),recheck_many=checks)
        self.assertEqual(draft.status,"draft")
        checks.assert_not_called()
        single.assert_not_called()

    def test_revocation_between_phases_discards_draft(self):
        checks=Mock(side_effect=[{"a":self.state,"b":self.state},
                                {"a":self.state,"b":{"allowed":False,"version":None,"content_hash":None}}])
        generator=Mock()
        generator.generate.return_value=GeneratedAnswer(text="내용",cited_chunk_ids=[self.a.chunk_id])
        current_states(self.auth,[self.a,self.b],Mock(),checks)  # B0 succeeded before generation.
        draft=create_draft(self.auth,"질문",PlannedSearchResult(status="ready",evidence=[self.a,self.b],message="found"),
                           generator,Mock(),Mock(),recheck_many=checks)
        self.assertEqual(draft.status,"draft")
        guard=OutputGuardrail(OutputPolicy(version="test",mask_rrn=True,mask_cards=True,mask_labeled_accounts=True,max_output_chars=12000))
        answer=guard.finalize(self.auth,draft,[self.a,self.b],Mock(),Mock(),recheck_many=checks)
        self.assertEqual(answer.status,"blocked")
        self.assertEqual(answer.sources,[])
        self.assertEqual(checks.call_count,2)

    def test_missing_final_batch_result_discards_generated_answer(self):
        generator=Mock()
        generator.generate.return_value=GeneratedAnswer(text="내용",cited_chunk_ids=[self.a.chunk_id])
        checks=Mock(return_value={"a":self.state})
        draft=create_draft(self.auth,"질문",PlannedSearchResult(status="ready",evidence=[self.a,self.b],message="found"),
                           generator,Mock(),Mock(),recheck_many=checks)
        self.assertEqual(draft.status,"draft")
        checks.assert_not_called()
        guard=OutputGuardrail(OutputPolicy(version="test",mask_rrn=True,mask_cards=True,mask_labeled_accounts=True,max_output_chars=12000))
        self.assertEqual(guard.finalize(self.auth,draft,[self.a,self.b],Mock(),Mock(),recheck_many=checks).status,"blocked")
        generator.generate.assert_called_once()

    def test_output_batches_full_generation_context_once(self):
        checks=Mock(return_value={"a":self.state,"b":self.state})
        policy=OutputPolicy(version="test",mask_rrn=True,mask_cards=True,mask_labeled_accounts=True,max_output_chars=12000)
        draft=DraftResult(status="draft",answer=GeneratedAnswer(text="내용이에요.",cited_chunk_ids=[self.a.chunk_id,self.a2.chunk_id,self.b.chunk_id]),
                          sources=[self.a,self.a2,self.b],generation_evidence=[self.a,self.a2,self.b],message="draft")
        result=OutputGuardrail(policy).finalize(self.auth,draft,draft.sources,Mock(side_effect=AssertionError("No single")),Mock(),recheck_many=checks)
        self.assertEqual(result.status,"answered")
        checks.assert_called_once_with(self.auth,["a","b"])

    def test_batch_is_not_cached_across_phases_or_requests(self):
        checks=Mock(return_value={"a":self.state})
        for _ in range(3):current_states(self.auth,[self.a,self.a2],Mock(),checks)
        self.assertEqual(checks.call_count,3)

    def test_document_backend_reads_identity_and_selected_rows_once(self):
        import local_stack
        fixture=load_policy_fixture()
        docs={d.document_id:d for d in fixture.documents}
        ids=["shared","employee-draft","foreign","missing"]
        payload={"auth":self.auth.model_dump(),"document_ids":ids+ids[:1]}
        handler=object.__new__(local_stack.BackendHandler)
        raw=json.dumps(payload).encode()
        handler.path="/document/check-many";handler.headers={"Content-Length":str(len(raw))}
        handler.rfile=io.BytesIO(raw);handler.wfile=io.BytesIO()
        handler.send_response=Mock();handler.send_header=Mock();handler.end_headers=Mock();handler.send_error=Mock()
        cursor=Mock()
        cursor.fetchall.return_value=[{"record":docs[uid].model_dump_json()} for uid in ids if uid in docs]
        connections=[]
        @contextmanager
        def db(schema):
            connections.append(schema);yield cursor
        facts=[u.model_dump() for u in fixture.users if u.workspace_id=="studio-a"]
        with patch("local_stack.db",db),patch("local_stack.backend_call",return_value={"users":facts}) as identity:
            handler.do_POST()
        handler.send_error.assert_not_called()
        identity.assert_called_once_with("/identity/context",self.auth)
        self.assertEqual(connections,["document"])
        cursor.execute.assert_called_once()
        self.assertIn("WHERE document_id IN",cursor.execute.call_args.args[0])
        self.assertEqual(cursor.execute.call_args.args[1],tuple(ids))
        result=validate_batch(json.loads(handler.wfile.getvalue()),ids)
        self.assertTrue(result["shared"]["allowed"])
        self.assertTrue(result["employee-draft"]["allowed"])
        for uid in ("foreign","missing"):
            self.assertEqual(result[uid],{"allowed":False,"version":None,"content_hash":None})


if __name__=="__main__":unittest.main()
