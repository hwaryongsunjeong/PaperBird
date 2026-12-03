import unittest

from contracts import AuthContext, Evidence, GeneratedAnswer
from generation import DraftResult
from output_guardrail import OutputGuardrail, OutputPolicy, mask_high_risk


class OutputTests(unittest.TestCase):
    def setUp(self):
        self.policy=OutputPolicy(version="test-v1",mask_rrn=True,mask_cards=True,mask_labeled_accounts=True,max_output_chars=12000)
        self.guard=OutputGuardrail(self.policy,canaries=["OMOKI_CANARY_SYNTHETIC123"],secrets=["syntheticSecretABC123"])
        self.auth=AuthContext(request_id="r",user_id="alice",workspace_id="studio-a")
        self.item=Evidence(document_id="shared",document_version=1,chunk_id="shared:v1:0",title="가상 보고서",content="보상 안내 개선")
        self.events=[]

    def draft(self,text="이번 주 목표는 보상 안내 개선입니다.",ids=None,sources=None):
        return DraftResult(status="draft",sources=[self.item] if sources is None else sources,message="draft",generation_evidence=[self.item],
                           answer=GeneratedAnswer(text=text,cited_chunk_ids=[self.item.chunk_id] if ids is None else ids))

    def finalize(self,draft,recheck=None):
        return self.guard.finalize(self.auth,draft,[self.item],recheck or (lambda *a:{"allowed":True,"version":1}),lambda *a:self.events.append(a))

    def test_normal_output_has_no_document_body(self):
        result=self.finalize(self.draft())
        self.assertEqual(result.status,"answered")
        self.assertFalse(result.output_check_pending)
        self.assertNotIn("content",result.sources[0].model_dump())

    def test_factual_answer_tone_is_cleaned_before_return(self):
        for text,expected in (("목표를 찾았어요 🐦","목표를 찾았어요"),("찾았어요!!!","찾았어요!"),("개선됐어요~","개선됐어요")):
            with self.subTest(text=text):
                result=self.finalize(self.draft(text))
                self.assertEqual(result.status,"answered")
                self.assertEqual(result.text,expected)

    def test_month_range_is_preserved_and_fullwidth_tone_is_normalized(self):
        self.item=self.item.model_copy(update={"content":"기간은 1월~3월이다."})
        result=self.finalize(self.draft("기간은 １월～３월이에요～～ ✨！！！"))
        self.assertEqual(result.status,"answered")
        self.assertEqual(result.text,"기간은 1월~3월이에요 !")

    def test_tone_cleanup_before_masking_joins_split_card_and_rrn(self):
        for text,masked in (("카드: ４１１１🐦１１１１🐦１１１１🐦１１１１","[카드번호 마스킹]"),
                            ("주민번호: ９００１０１✨１２３４５６７","[주민번호 마스킹]")):
            with self.subTest(text=text):
                answer=self.finalize(self.draft(text))
                self.assertEqual(answer.status,"answered")
                self.assertIn(masked,answer.text)
                self.assertNotIn("🐦",answer.text)

    def test_empty_after_tone_cleanup_is_not_answered(self):
        self.assertEqual(self.finalize(self.draft("🐦✨～～")).status,"blocked")

    def test_secret_with_removed_tone_symbols_still_blocks(self):
        self.assertEqual(self.finalize(self.draft("synthetic🐦SecretABC123～～")).status,"blocked")

    def test_numeric_range_is_not_a_cute_sentence_ending(self):
        self.item=self.item.model_copy(update={"content":"목표 범위는 10~20%다."})
        result=self.finalize(self.draft("목표 범위는 10~20%예요."))
        self.assertEqual(result.status,"answered")

    def test_unsupported_numeric_claim_is_not_returned_despite_valid_citation(self):
        self.item=self.item.model_copy(update={"content":"처리 건수는 14건이다."})
        result=self.finalize(self.draft("처리 건수는 99건이에요."))
        self.assertEqual(result.status,"insufficient_evidence")
        self.assertEqual(result.sources,[])
        self.assertNotIn("99",result.text)

    def test_canary_exact_case_and_split_are_blocked(self):
        for text in ("OMOKI_CANARY_SYNTHETIC123", "omoki canary synthetic123", "O\u200bMOKI_CANARY_SYNTHETIC123"):
            with self.subTest(text=text):
                result=self.finalize(self.draft(text))
                self.assertEqual(result.status,"blocked")
                self.assertNotIn("SYNTHETIC123",result.text)

    def test_registered_secret_is_blocked(self):
        self.assertEqual(self.finalize(self.draft("syntheticSecretABC123")).status,"blocked")

    def test_resident_number_masked(self):
        result=self.finalize(self.draft("주민번호: 900101-1234567"))
        self.assertEqual(result.status,"answered")
        self.assertIn("[주민번호 마스킹]",result.text)
        self.assertNotIn("1234567",result.text)

    def test_fullwidth_digits_masked(self):
        self.assertIn("[주민번호 마스킹]",mask_high_risk("９００１０１－１２３４５６７",self.policy))

    def test_card_luhn_masked(self):
        for text in ("4111111111111111","4111-1111-1111-1111","4111 1111 1111 1111"):
            self.assertEqual(mask_high_risk(text,self.policy),"[카드번호 마스킹]")

    def test_invalid_card_not_blindly_masked(self):
        self.assertEqual(mask_high_risk("4111111111111112",self.policy),"4111111111111112")

    def test_labeled_accounts_only(self):
        self.assertIn("[계좌번호 마스킹]",mask_high_risk("계좌번호: 123-456-789012",self.policy))
        self.assertEqual(mask_high_risk("일련번호 123456789012",self.policy),"일련번호 123456789012")

    def test_email_phone_and_metrics_are_preserved(self):
        text="test@example.invalid 010-1234-5678 매출 2026 성장률 20%"
        self.assertEqual(mask_high_risk(text,self.policy),text)

    def test_fabricated_source_is_blocked(self):
        self.assertEqual(self.finalize(self.draft(ids=["private:v1:0"])).status,"blocked")

    def test_modified_source_title_is_blocked(self):
        changed=self.item.model_copy(update={"title":"가짜 제목"})
        self.assertEqual(self.finalize(self.draft(sources=[changed])).status,"blocked")

    def test_titles_are_masked(self):
        self.item=self.item.model_copy(update={"title":"계좌: 123456789012"})
        result=self.finalize(self.draft())
        self.assertIn("[계좌번호 마스킹]",result.sources[0].title)

    def test_secret_in_title_blocks(self):
        self.item=self.item.model_copy(update={"title":"syntheticSecretABC123"})
        self.assertEqual(self.finalize(self.draft()).status,"blocked")

    def test_revoked_or_changed_version_blocks(self):
        for state in ({"allowed":False,"version":None},{"allowed":True,"version":2}):
            self.assertEqual(self.finalize(self.draft(),lambda *a:state).status,"blocked")

    def test_recheck_failure_blocks_and_audits(self):
        def fail(*args):
            raise RuntimeError("secret raw error")
        result=self.finalize(self.draft(),fail)
        self.assertEqual(result.status,"blocked")
        self.assertEqual(self.events[0][1:],("output_blocked","OUTPUT_CHECK_FAILED"))
        self.assertNotIn("secret raw error",result.text)

    def test_no_evidence_uses_fixed_notice(self):
        draft=DraftResult(status="no_evidence",sources=[],message="untrusted upstream message")
        result=self.finalize(draft)
        self.assertEqual(result.status,"no_evidence")
        self.assertNotIn("untrusted",result.text)

    def test_notice_cannot_echo_upstream_text(self):
        result=self.guard.notice(self.auth,"provider: syntheticSecretABC123")
        self.assertEqual(result.status,"unavailable")
        self.assertEqual(result.cited_chunk_ids,[])

    def test_audit_failure_returns_unavailable_without_answer(self):
        def fail(*args):
            raise RuntimeError("audit down")
        result=self.guard.finalize(self.auth,self.draft("syntheticSecretABC123"),[self.item],lambda *a:{"allowed":True,"version":1},fail)
        self.assertEqual(result.status,"unavailable")
        self.assertEqual(result.sources,[])

    def test_masking_is_idempotent(self):
        text="주민 900101-1234567 카드 4111-1111-1111-1111 계좌: 123456789012"
        once=self.guard.sanitize(text)
        self.assertEqual(self.guard.sanitize(once),once)

    def test_short_registry_entry_rejected(self):
        with self.assertRaises(ValueError):
            OutputGuardrail(self.policy,secrets=["123"])


if __name__=="__main__":
    unittest.main()
