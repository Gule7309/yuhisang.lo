"""Research Journey — dated, factual, bilingual static pages."""
import sys
import unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/"scripts"))
import build_journey_pages as journey

PROFILE={"short_name":"Example","name_en":"Example","name_zh":"範例"}

class ResearchJourneyTests(unittest.TestCase):
    def test_only_public_month_dated_records(self):
        news=[{"date":"2026-09","title_en":"New studies","title_zh":"升學","published":True},
              {"date":"2026","title_en":"Year only","published":True},
              {"date":"2026-10","title_en":"Private","published":False}]
        notes=[{"date":"2026-10","title_en":"Agent notes","title_zh":"Agent 筆記",
                "summary_en":"An open question","summary_zh":"待探索問題","published":True},
               {"date":"2026-00","title_en":"Invalid","published":True}]
        result=journey.dated_events(news,notes)
        self.assertEqual(len(result),2)
        self.assertEqual([x["date"] for x in result],["2026-10","2026-09"])
        self.assertEqual([x["type"] for x in result],["notes","milestones"])

    def test_bilingual_canonical_and_accessible_filters(self):
        events=journey.dated_events(
            [{"date":"2026-08","title_en":"Freiburg exchange","title_zh":"弗萊堡交換",
              "published":True}],
            [{"date":"2026-10","title_en":"Research note","title_zh":"研究筆記",
              "summary_en":"Not a result","summary_zh":"不是實驗結果","published":True}])
        en=journey.journey_page(events,PROFILE,"en")
        zh=journey.journey_page(events,PROFILE,"zh")
        self.assertIn('rel="canonical" href="https://gule7309.github.io/yuhisang.lo/journey/"',en)
        self.assertIn('hreflang="zh-Hant"',en)
        self.assertIn('data-journey-filter="notes" aria-pressed="false"',en)
        self.assertIn('datetime="2026-10"',en)
        self.assertIn("Not a result",en)
        self.assertIn("不是實驗結果",zh)
        self.assertIn('lang="zh-Hant"',zh)
        self.assertIn('id="main"',zh)

    def test_escape_untrusted_source_text(self):
        events=journey.dated_events(
            [{"date":"2026-09","title_en":"<script>alert(1)</script>",
              "title_zh":"文本","published":True}],[])
        html=journey.journey_page(events,PROFILE,"en")
        self.assertNotIn("<script>alert(1)</script>",html)
        self.assertIn("&lt;script&gt;",html)

    def test_research_archive_links_to_journey(self):
        path=ROOT/"scripts/build_research_pages.py"
        source=path.read_text(encoding="utf-8")
        self.assertIn("Explore the research journey",source)
        self.assertIn("探索研究歷程",source)

if __name__=="__main__":
    unittest.main()
