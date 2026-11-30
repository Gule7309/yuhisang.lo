"""Phase 30: truthful milestone history and search-discovery metadata."""
import sys
import tempfile
import unittest
from pathlib import Path
from xml.etree import ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
import build_project_pages as project
import build_research_pages as research

PROFILE = {"name_en": "Example", "name_zh": "範例", "short_name": "Example"}
ITEM = {"slug": "sample-project", "category": "project", "published": True,
        "title_en": "Sample project", "title_zh": "示範專案",
        "summary_en": "A public demonstration", "summary_zh": "公開示範"}

class ProjectEvolutionTests(unittest.TestCase):
    def test_no_version_history_is_invented(self):
        markup = project.details(ITEM, PROFILE, "en")
        self.assertNotIn('id="versions"', markup)

    def test_only_factual_complete_milestones_are_rendered(self):
        item = {**ITEM, "current_version": "v1.2", "version_history": [
            {"version": "v1.2", "date": "2026-11-15",
             "changes_en": "Added test-backed search",
             "changes_zh": "新增有測試支持的搜尋",
             "evidence_url": "https://github.com/example/repo/releases/tag/v1.2"},
            {"version": "v1.1", "date": "2026-09-02",
             "changes_en": "Earlier prototype", "changes_zh": "早期原型"},
            {"version": "v0.1", "date": "", "changes_en": "Unverified"},
        ]}
        en = project.details(item, PROFILE, "en")
        zh = project.details(item, PROFILE, "zh")
        self.assertIn('id="versions"', en)
        self.assertIn('datetime="2026-11-15"', en)
        self.assertIn('>Current</span>', en)
        self.assertIn("Earlier prototype", en)
        self.assertNotIn("Unverified", en)
        self.assertIn("新增有測試支持的搜尋", zh)
        self.assertIn("版本歷程", zh)

    def test_bad_version_links_not_rendered(self):
        item = {**ITEM, "version_history": [
            {"version": "<script>x</script>", "date": "2026-11-15",
             "changes_en": "<img onerror=alert(1)>", "changes_zh": "說明",
             "evidence_url": "javascript:alert(1)"},
        ]}
        markup = project.project_versions(item, "en")
        self.assertIn("&lt;script&gt;", markup)
        self.assertNotIn('href="javascript:', markup)
        self.assertNotIn("<img onerror", markup)

    def test_valid_update_date_requires_real_calendar_day(self):
        self.assertEqual(project.valid_update_date("2026-11-30"), "2026-11-30")
        for value in ["", "today", "2026-02-30", "2026-11-3", "2026-13-01"]:
            self.assertEqual(project.valid_update_date(value), "")

    def test_sitemap_lastmod_added_only_when_explicit(self):
        old_root = research.ROOT
        try:
            with tempfile.TemporaryDirectory() as directory:
                research.ROOT = Path(directory)
                p = research.ROOT / "sitemap.xml"
                p.write_text('<?xml version="1.0"?>'
                             '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'
                             '<url><loc>https://example.org/project/</loc>'
                             '<lastmod>2026-11-15</lastmod></url></urlset>', encoding="utf-8")
                research.merge_sitemap([
                    ("https://example.org/research/", ""),
                    ("https://example.org/research/note/", "2026-11-22"),
                ])
                ns={"sm": research.SITEMAP_NS}
                tree=ET.parse(p)
                url_nodes=tree.findall(".//sm:url", ns)
                found={u.find("sm:loc",ns).text:u.find("sm:lastmod",ns) for u in url_nodes}
                self.assertEqual(found["https://example.org/project/"].text,"2026-11-15")
                self.assertIsNone(found["https://example.org/research/"])
                self.assertEqual(found["https://example.org/research/note/"].text,"2026-11-22")
        finally:
            research.ROOT=old_root

    def test_breadcrumb_jsonld_matches_real_navigation_and_escapes_scripts(self):
        import json
        import re
        item={**ITEM,"title_en":'</script><img src=x>'}
        markup=project.details(item, PROFILE, "en")
        script=re.search(r'<script type="application/ld\+json">(.*?)</script>', markup)
        self.assertIsNotNone(script)
        data=json.loads(script.group(1))
        self.assertEqual(data["@type"],"BreadcrumbList")
        self.assertEqual(len(data["itemListElement"]),3)
        self.assertEqual(data["itemListElement"][-1]["item"],
                         "https://gule7309.github.io/yuhisang.lo/projects/sample-project/")
        self.assertEqual(data["itemListElement"][-1]["name"], '</script><img src=x>')
        self.assertNotIn('</script><img',script.group(1))
        research_item={"slug":"example-research","category":"research","published":True,
                       "title_en":"Research note","title_zh":"研究筆記",
                       "summary_en":"A developing direction","summary_zh":"探索中的方向"}
        html=research.research_details(research_item, PROFILE, "zh")
        self.assertIn('"@type":"BreadcrumbList"',html)
        self.assertNotIn('"@type":"ScholarlyArticle"',html)

    def test_cms_schema_contains_optional_release_fields(self):
        contents=(ROOT/"admin/config.yml").read_text(encoding="utf-8")
        for key in ["updated_on", "current_version", "version_history", "changes_en", "changes_zh", "evidence_url"]:
            self.assertIn("name: "+key, contents)

if __name__=="__main__":
    unittest.main()
