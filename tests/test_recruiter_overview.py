"""Quick recruiter index preserves evidence boundaries and bilingual navigation."""
import sys
import unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/"scripts"))
import build_recruiter_overview as overview

PROFILE={"short_name":"Example","name_en":"Example","name_zh":"範例",
         "cv_url":"https://example.org/cv.pdf",
         "socials":[{"label":"GitHub","url":"https://github.com/example"}]}
PROJECT={
 "slug":"example-work","published":True,"category":"project","order":1,
 "title_en":"Example work","title_zh":"範例作品",
 "summary_en":"An engineering prototype","summary_zh":"工程原型",
 "role_en":"Implemented testing","role_zh":"負責測試",
 "engineering_decisions":[{"title_en":"Use local test fixtures","title_zh":"使用本地測試資料",
                           "rationale_en":"Avoid real credentials","rationale_zh":"避免真實帳號"}],
 "verification_evidence":[{"title_en":"Unit tests","title_zh":"單元測試",
                            "detail_en":"Local scope","detail_zh":"本地驗證",
                            "status":"limited"}]
}
RESEARCH={"slug":"question","published":True,"category":"research","order":2,
          "title_en":"Question","title_zh":"研究問題",
          "summary_en":"Work in progress","summary_zh":"持續探索",
          "publication_status":"work_in_progress"}

class RecruiterOverviewTests(unittest.TestCase):
 def test_unpublished_projects_never_appear(self):
  works=[PROJECT,{**PROJECT,"slug":"private","published":False}]
  page=overview.overview(works,PROFILE,"en")
  self.assertIn("/projects/example-work/",page)
  self.assertNotIn("/projects/private/",page)
  self.assertNotIn("private",page)

 def test_evidence_status_is_not_promoted(self):
  self.assertEqual(overview.evidence_label(PROJECT,"en"),"Limited scope: Unit tests")
  item={**PROJECT,"verification_evidence":[{"title_en":"Future benchmarking",
          "detail_en":"Not performed","status":"pending"}]}
  self.assertEqual(overview.evidence_label(item,"en"),
                   "Not yet validated: Future benchmarking")
  self.assertNotIn("Tested:",overview.evidence_label(item,"en"))

 def test_bilingual_pages_have_actual_canonical_alternates(self):
  en=overview.overview([PROJECT,RESEARCH],PROFILE,"en")
  zh=overview.overview([PROJECT,RESEARCH],PROFILE,"zh")
  self.assertIn('rel="canonical" href="https://gule7309.github.io/yuhisang.lo/overview/"',en)
  self.assertIn('hreflang="zh-Hant"',en)
  self.assertIn('lang="zh-Hant"',zh)
  self.assertIn("工程與研究快速導覽",zh)
  self.assertIn("避免真實帳號",zh)
  self.assertIn("/zh/research/question/",zh)
  self.assertIn("Work in progress",en)
  self.assertIn("limited",en.lower())
  self.assertIn('href="https://example.org/cv.pdf"',en)

 def test_missing_role_does_not_generate_claims(self):
  no_evidence={**PROJECT,"role_en":"","role_zh":"",
    "engineering_decisions":[],"verification_evidence":[]}
  self.assertEqual(overview.featured_projects([no_evidence]),[])
  html=overview.overview([no_evidence],PROFILE,"en")
  self.assertIn("No published engineering case studies",html)
  self.assertNotIn("Implemented testing",html)

 def test_escapes_untrusted_content(self):
  unsafe={**PROJECT,"title_en":"<script>alert(1)</script>",
          "role_en":'"><img src=x onerror=alert(1)>'}
  html=overview.overview([unsafe],PROFILE,"en")
  self.assertIn("&lt;script&gt;",html)
  self.assertNotIn("<script>alert(1)</script>",html)
  self.assertNotIn('<img src=x onerror=alert(1)>',html)

if __name__=="__main__": unittest.main()
