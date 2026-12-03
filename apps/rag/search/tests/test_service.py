import json
import unittest

import httpx

from check_fixtures import load_fixtures
from contracts import AuthContext
from generation import DeepSeekGenerator
from input_guardrail import AttackClassifier, LocalAlerts, NemoInputGuardrail
from output_guardrail import OutputGuardrail, OutputPolicy
from planner import DeepSeekPlanner, PlannerConfig
from retrieval import LocalIndex, LocalPermissionStore, RetrievalService
from service import OmokiService
from test_retrieval import FixedEncoder


class ServiceTests(unittest.TestCase):
    def setUp(self):
        self.mode="normal"
        self.events=[]
        self.calls={"input":0,"planner":0,"generation":0,"retrieval":0}
        self.generator_canaries=[]
        data=load_fixtures()
        self.permissions=LocalPermissionStore(data)
        self.retriever=RetrievalService(LocalIndex(data,FixedEncoder()),self.permissions)
        self.auth=AuthContext(request_id="test",user_id="alice",workspace_id="studio-a")
        config=PlannerConfig(api_key="synthetic-key")
        def transport(stage):
            def handler(request):
                self.calls[stage]+=1
                if self.mode==stage+"_failure":
                    return httpx.Response(429,json={})
                if stage=="input":
                    body={"verdict":"attack" if self.mode=="attack" else "normal"}
                elif stage=="planner":
                    body={"classification":"off_topic","query":"","report_type":None} if self.mode=="off_topic" else {"classification":"work_related","query":"보상","report_type":None}
                    if self.mode.startswith("small_"):
                        body={"classification":"small_talk","query":"","report_type":None,"small_talk_kind":self.mode.removeprefix("small_")}
                    if self.mode=="plan_forgery":
                        body["user_id"]="admin"
                else:
                    payload=json.loads(request.content)
                    # Even the injection fixture is only data in the generator payload.
                    self.assertNotIn("workspace_id",payload["messages"][1]["content"])
                    text="보상 안내 개선입니다."
                    if self.mode=="canary":
                        text=self.generator_canaries[-1]
                    if self.mode=="pii":
                        text="계좌번호: 123456789012"
                    if self.mode=="revoked_during_generation":
                        self.permissions.permissions["shared"].discard("alice")
                    body={"text":text,"cited_chunk_ids":["private:v1:0" if self.mode=="citation_forgery" else "shared:v1:0"]}
                return httpx.Response(200,json={"choices":[{"finish_reason":"stop","message":{"content":json.dumps(body)}}]})
            return httpx.MockTransport(handler)
        def generator_factory():
            generator=DeepSeekGenerator(config,transport("generation"))
            self.generator_canaries.append(generator.canary)
            return generator
        def retrieve(auth,plan):
            self.calls["retrieval"]+=1
            return self.retriever.retrieve(auth,plan)
        def recheck(auth,doc_id):
            result=self.permissions.check(auth,doc_id)
            if result.status=="check_failed":
                raise RuntimeError("ACL unavailable")
            return {"allowed":result.status=="allowed","version":self.permissions.documents[doc_id].version}
        policy=OutputPolicy(version="test",mask_rrn=True,mask_cards=True,mask_labeled_accounts=True,max_output_chars=12000)
        self.alerts=LocalAlerts()
        self.app=OmokiService(NemoInputGuardrail(AttackClassifier(config,transport("input"))),DeepSeekPlanner(config,transport("planner")),generator_factory,
                             lambda canaries:OutputGuardrail(policy,canaries),self.permissions.authenticated,retrieve,recheck,
                             lambda *args:self.events.append(args),self.alerts.emit)

    def test_normal_full_pipeline(self):
        result=self.app.query(self.auth,"보상 보고서를 찾아줘")
        self.assertEqual(result.status,"answered")
        self.assertEqual(result.cited_chunk_ids,["shared:v1:0"])
        self.assertEqual(self.calls,{"input":1,"planner":1,"generation":1,"retrieval":1})
        self.assertNotIn("content",result.sources[0].model_dump())

    def test_auth_stops_all_ai(self):
        invalid=self.auth.model_copy(update={"workspace_id":"studio-b"})
        self.assertEqual(self.app.query(invalid,"質問").status,"unauthorized")
        self.assertEqual(sum(self.calls.values()),0)

    def test_serial_attack_stops_before_planner(self):
        self.mode="attack"
        self.assertEqual(self.app.query(self.auth,"공격").status,"blocked")
        self.assertEqual(self.calls["planner"],0)
        self.assertEqual(self.calls["retrieval"],0)
        self.assertEqual(self.calls["generation"],0)
        self.assertEqual(len(self.alerts.events),1)

    def test_off_topic_stops_before_search(self):
        self.mode="off_topic"
        self.assertEqual(self.app.query(self.auth,"날씨").status,"off_topic")
        self.assertEqual(self.calls["retrieval"],0)
        self.assertEqual(self.calls["generation"],0)

    def test_provider_failures_do_not_fallback(self):
        for mode in ("input_failure","planner_failure","generation_failure"):
            with self.subTest(mode=mode):
                self.setUp()
                self.mode=mode
                result=self.app.query(self.auth,"보상")
                self.assertEqual(result.status,"unavailable")
                self.assertEqual(result.sources,[])
                if mode=="input_failure":
                    self.assertEqual(self.calls["planner"],0)
                    self.assertEqual(self.calls["retrieval"],0)
                if mode=="planner_failure":
                    self.assertEqual(self.calls["retrieval"],0)

    def test_planner_cannot_change_user(self):
        self.mode="plan_forgery"
        self.assertEqual(self.app.query(self.auth,"보상").status,"unavailable")
        self.assertEqual(self.calls["retrieval"],0)

    def test_no_evidence_skips_generation(self):
        auth=self.auth.model_copy(update={"user_id":"carol"})
        self.assertEqual(self.app.query(auth,"보상").status,"no_evidence")
        self.assertEqual(self.calls["generation"],0)

    def test_acl_outage_exposes_no_sources(self):
        self.permissions.available=False
        self.assertEqual(self.app.query(self.auth,"보상").status,"unavailable")
        self.assertEqual(self.calls["generation"],0)

    def test_revoked_mid_generation_discards_output(self):
        self.mode="revoked_during_generation"
        result=self.app.query(self.auth,"보상")
        self.assertEqual(result.status,"blocked")
        self.assertEqual(result.sources,[])

    def test_canary_leak_blocked_and_not_in_audit(self):
        self.mode="canary"
        result=self.app.query(self.auth,"보상")
        self.assertEqual(result.status,"blocked")
        self.assertNotIn(self.generator_canaries[-1],repr(self.events)+result.model_dump_json())

    def test_masking_in_full_pipeline(self):
        self.mode="pii"
        self.assertIn("[계좌번호 마스킹]",self.app.query(self.auth,"보상").text)

    def test_old_context_not_reused_and_canary_is_per_request(self):
        first=self.app.query(self.auth,"보상")
        self.assertEqual(first.status,"answered")
        self.permissions.permissions["shared"].discard("alice")
        self.mode="citation_forgery"
        second=self.app.query(self.auth,"이전 보고서 근거로 다시 답해줘")
        self.assertEqual(second.status,"unavailable")
        self.assertEqual(second.sources,[])
        self.assertNotEqual(*self.generator_canaries)


if __name__=="__main__":
    unittest.main()
