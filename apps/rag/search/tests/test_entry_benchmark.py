import unittest
from unittest.mock import patch

from benchmark_entry import summaries, assert_synthetic_context, main
from document_policy import load_policy_fixture
from contracts import Evidence
from evidence_selection import body_hash
from retrieval import chunk_text


class BenchmarkSummaryTests(unittest.TestCase):
    def row(self,pair,mode,total,valid=True):
        return {"pair":pair,"mode":mode,"total_seconds":total,"comparable":valid,
                "status":"answered" if valid else "unavailable","entry_seconds":total/2,
                "stage_seconds":{"input":.2,"planner":.3,"generation":.4}}

    def test_pairing_is_by_id_not_execution_order(self):
        rows=[self.row(1,"serial",5),self.row(1,"parallel",3),self.row(2,"parallel",4),self.row(2,"serial",6)]
        result=summaries(rows)
        self.assertEqual(result["serial"]["mean_seconds"],5.5)
        self.assertEqual(result["parallel"]["mean_seconds"],3.5)
        self.assertEqual(result["paired"]["mean_saved_seconds"],2)
        self.assertEqual(result["paired"]["complete_pairs"],2)

    def test_failure_is_reported_and_excluded_from_speed_claim(self):
        rows=[self.row(1,"serial",5),self.row(1,"parallel",.1,False),self.row(2,"serial",4),self.row(2,"parallel",3)]
        result=summaries(rows)
        self.assertEqual(result["parallel"]["attempts"],2)
        self.assertEqual(result["parallel"]["comparable_answers"],1)
        self.assertEqual(result["paired"]["complete_pairs"],1)
        self.assertEqual(result["paired"]["mean_saved_seconds"],1)
        self.assertEqual(result["parallel"]["all_attempt_mean_seconds"],1.55)
        self.assertEqual(result["paired"]["entry_complete_pairs"],2)

    def test_empty_partial_report_does_not_invent_averages(self):
        result=summaries([])
        self.assertEqual(result["paired"]["complete_pairs"],0)
        self.assertNotIn("mean_seconds",result["serial"])

    def test_serial_mode_requires_live_opt_in(self):
        with patch("sys.argv",["benchmark_entry.py","--mode","serial"]),patch("benchmark_entry.local_runtime") as runtime:
            self.assertEqual(main(),0)
            runtime.assert_not_called()

    def test_external_context_must_match_known_synthetic_fixture_exactly(self):
        doc=load_policy_fixture().documents[0]
        chunk=Evidence(document_id=doc.document_id,document_version=doc.version,chunk_id=f"{doc.document_id}:v{doc.version}:0",
                       title=doc.title,content=chunk_text(doc.content)[0],source_hash=body_hash(doc.content))
        assert_synthetic_context([chunk])
        for change in ({"content":"private added DB text"},{"document_id":"unknown"},{"title":"different"},{"source_hash":None}):
            with self.subTest(change=change),self.assertRaises(Exception):
                assert_synthetic_context([chunk.model_copy(update=change)])


if __name__=="__main__":unittest.main()
