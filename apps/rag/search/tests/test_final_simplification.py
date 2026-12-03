"""Exercise real search/policy code around B0 without a live DB or paid models."""
import unittest
from unittest.mock import Mock, patch

from contracts import AuthContext, ContentRequest, Evidence, GeneratedAnswer, InputVerdict, SearchPlan
from content_backend import read_named_content
from document_policy import DocumentPolicy, load_policy_fixture
from evidence_selection import body_hash
from local_stack import search
from output_guardrail import OutputGuardrail, OutputPolicy
from service import OmokiService


class SimplificationTests(unittest.TestCase):
    def setUp(self):
        f=load_policy_fixture()
        self.policy=DocumentPolicy(f.users,f.documents)
        self.auth=AuthContext(request_id="simplification",user_id="alice",workspace_id="studio-a")
        self.items=[]
        for did in ("shared","employee-submitted"):
            d=self.policy.documents[did]
            self.items.append(Evidence(document_id=did,document_version=d.version,chunk_id=f"{did}:v{d.version}:0",
                                       title=d.title,content=d.content,source_hash=body_hash(d.content)))
        self.paths=[]
        self.authorize=Mock(side_effect=lambda auth:self.policy.user(auth) is not None)
        self.generator=Mock(canary="SYNTHETIC_CANARY_TOKEN")
        self.on_generate=lambda:None
        def generate(question,evidence,request=None):
            self.on_generate()
            return GeneratedAnswer(text="개선 내용이에요.",cited_chunk_ids=[evidence[0].chunk_id])
        self.generator.generate.side_effect=generate
        self.plan=SearchPlan(classification="work_related",query="개선")
        self.on_plan=lambda:None
        def planning(question):
            self.on_plan()
            return self.plan
        encoder=Mock()
        encoder.encode.return_value=[Mock(tolist=Mock(return_value=[.1,.2]))]
        policy=OutputPolicy(version="test",mask_rrn=True,mask_cards=True,mask_labeled_accounts=True,max_output_chars=12000)
        self.app=OmokiService(Mock(check=Mock(return_value=InputVerdict(status="normal",reason_code="ALLOWED"))),
                             Mock(plan=Mock(side_effect=planning)),lambda:self.generator,
                             lambda tokens:OutputGuardrail(policy,tokens),self.authorize,
                             lambda auth,plan:search(auth,plan,encoder,backend=self.backend),Mock(),Mock(),Mock(),
                             recheck_many=lambda auth,ids:self.backend("/document/check-many",auth,document_ids=ids)["results"])

    def backend(self,path,auth,**kwargs):
        self.paths.append(path)
        if path=="/document/content":
            return read_named_content(self.policy,auth,ContentRequest.model_validate(kwargs["content"])).model_dump()
        if path=="/document/check-many":
            results={}
            for did in kwargs["document_ids"]:
                doc=self.policy.documents[did]
                allowed=self.policy.body_allowed(auth,doc)
                results[did]={"allowed":allowed,"version":doc.version if allowed else None,
                              "content_hash":body_hash(doc.content) if allowed else None}
            return {"results":results}
        raise AssertionError(f"Unexpected API: {path}")

    def ask(self):
        points=[{"payload":e.model_dump(),"score":.99} for e in self.items]
        with patch("local_stack.qrequest",return_value={"result":{"points":points}}),patch("local_stack.audit"):
            return self.app.query(self.auth,"개선 내용을 설명해 줘")

    def revoke(self,did):
        d=self.policy.documents[did]
        d.creator_id="bob";d.author_ids=["bob"];d.reference_ids=[]
        self.assertFalse(self.policy.body_allowed(self.auth,d))

    def test_only_a_b0_and_final_no_c_or_b1(self):
        answer=self.ask()
        self.assertEqual(answer.status,"answered")
        self.authorize.assert_called_once_with(self.auth)
        self.assertEqual(self.paths,["/document/check-many","/document/check-many"])

    def test_revoked_before_b0_is_excluded_and_allowed_candidates_continue(self):
        self.on_plan=lambda:self.revoke("shared")
        self.assertEqual(self.ask().status,"answered")
        sent=self.generator.generate.call_args.args[1]
        self.assertEqual({e.document_id for e in sent},{"employee-submitted"})

    def test_all_revoked_before_b0_skips_generation(self):
        self.on_plan=lambda:[self.revoke(e.document_id) for e in self.items]
        self.assertEqual(self.ask().status,"no_evidence")
        self.generator.generate.assert_not_called()

    def test_missing_b0_batch_result_skips_generation(self):
        backend=self.backend
        def incomplete(path,auth,**kwargs):
            result=backend(path,auth,**kwargs)
            if path=="/document/check-many":result["results"].pop("employee-submitted",None)
            return result
        self.backend=incomplete
        self.assertEqual(self.ask().status,"unavailable")
        self.generator.generate.assert_not_called()

    def test_uncited_change_after_b0_discards_answer_at_final(self):
        for change in ("revoke","version","hash"):
            with self.subTest(change=change):
                self.setUp()
                def alter():
                    doc=self.policy.documents["employee-submitted"]
                    if change=="revoke":self.revoke(doc.document_id)
                    elif change=="version":doc.version+=1
                    else:doc.content+=" 변경"
                self.on_generate=alter
                result=self.ask()
                self.assertEqual(result.status,"blocked")
                self.assertEqual(result.sources,[])
                self.assertEqual(self.generator.generate.call_count,1)

    def test_deactivated_after_a_before_b0_never_sends_body_in_either_route(self):
        for named in (False,True):
            with self.subTest(named=named):
                self.setUp()
                if named:self.plan=SearchPlan(classification="work_related",query="요약",content=ContentRequest(task="summary",titles=[self.items[0].title]))
                self.on_plan=lambda:setattr(self.policy.users["alice"],"active",False)
                result=self.ask()
                self.assertNotEqual(result.status,"answered")
                self.assertEqual(result.sources,[])
                self.generator.generate.assert_not_called()
                self.authorize.assert_called_once()
                self.assertNotIn("/identity/verify",self.paths)
                self.assertIn("/document/content" if named else "/document/check-many",self.paths)

    def test_named_deactivation_after_content_before_b0_skips_model(self):
        self.plan=SearchPlan(classification="work_related",query="요약",content=ContentRequest(task="summary",titles=[self.items[0].title]))
        backend=self.backend
        def deactivate_after_read(path,auth,**kwargs):
            result=backend(path,auth,**kwargs)
            if path=="/document/content":self.policy.users["alice"].active=False
            return result
        self.backend=deactivate_after_read
        result=self.ask()
        self.assertEqual(result.status,"unavailable")
        self.assertEqual(self.paths,["/document/content","/document/check-many"])
        self.generator.generate.assert_not_called()

    def test_stale_version_or_hash_at_b0_prevents_model_transmission(self):
        for change in ("version","hash"):
            with self.subTest(change=change):
                self.setUp()
                def alter():
                    doc=self.policy.documents["shared"]
                    if change=="version":doc.version+=1
                    else:doc.content+=" 변경"
                self.on_plan=alter
                self.assertEqual(self.ask().status,"unavailable")
                self.generator.generate.assert_not_called()


if __name__=="__main__":unittest.main()
