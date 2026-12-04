import unittest

from contracts import Evidence
from evidence_selection import keyword_scores, select_topic_evidence


def chunk(doc,number,content,title="보고"):
    return Evidence(document_id=doc,document_version=1,chunk_id=f"{doc}:v1:{number}",title=title,content=content)


class KeywordSearchTests(unittest.TestCase):
    def setUp(self):
        self.launch=chunk("launch",0,"정식 출시일을 3월 18일로 잡는다.")
        self.bag=chunk("bag",0,"가방을 60칸으로 늘린다.")
        self.level=chunk("level",0,"독 안개 구간을 수정한다.")
        self.all=[self.launch,self.bag,self.level]

    def select(self,query,scored):
        chunks=[c for c,_ in scored]
        return select_topic_evidence(scored,query,dict(zip((c.chunk_id for c in chunks),keyword_scores(query,chunks))))

    def test_exact_wording_survives_low_vector_score_and_particles(self):
        scored=[(self.launch,0.2),(self.bag,0.3),(self.level,0.3)]
        self.assertEqual(select_topic_evidence(scored,"정식 출시일"),[])
        self.assertEqual(self.select("정식 출시일",scored),[self.launch])

    def test_unrelated_question_still_has_no_evidence(self):
        self.assertEqual(self.select("점심 식당 메뉴",[(c,0.3) for c in self.all]),[])

    def test_scores_are_bounded_and_empty_query_matches_nothing(self):
        self.assertTrue(all(0<=s<=1 for s in keyword_scores("가방 60칸",self.all)))
        self.assertEqual(keyword_scores("?!",self.all),[0.0]*3)
        self.assertEqual(keyword_scores("가방",[]),[])

    def test_neighbouring_section_joins_only_for_a_relevant_document(self):
        cause=chunk("launch",1,"확인 요청이 한 줄로 처리됐다.")
        result=self.select("정식 출시일",[(self.launch,0.2),(cause,0.1),(self.bag,0.3)])
        self.assertEqual(result,[self.launch,cause])

    def test_per_document_and_total_caps(self):
        scored=[(chunk(f"d{d}",n,f"정식 출시일 {d} {n}"),0.5) for d in range(4) for n in range(8)]
        result=self.select("정식 출시일",scored)
        self.assertEqual(len(result),10)
        self.assertLessEqual(max(sum(c.document_id==f"d{d}" for c in result) for d in range(4)),5)


if __name__=="__main__":
    unittest.main()
