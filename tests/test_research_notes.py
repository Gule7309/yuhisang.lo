"""Phase 32 — Indexable notes, hand-curated links and safe public visibility."""
import sys
import unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/"scripts"))
import build_notes_pages as notes

PROFILE={"short_name":"Example","name_en":"Example","name_zh":"範例"}
PUBLIC={"slug":"ask-first","date":"2026-10","type":"Research Note",
 "title_en":"Ask first","title_zh":"先問再做","summary_en":"Why clarification matters",
 "summary_zh":"釐清的重要性","body_en":"A research question, not a result.",
 "body_zh":"研究問題，不是成果。","published":True,"related_notes":["confidence"]}
RELATED={"slug":"confidence","date":"2026-09","title_en":"Confidence",
 "title_zh":"信心","summary_en":"A second note","summary_zh":"第二篇",
 "body_en":"Some ideas.","body_zh":"一些想法。","published":True}
HIDDEN={"slug":"secret","title_en":"Not public","published":False}

class NotesGardenTests(unittest.TestCase):
    def test_only_public_slug_safe_notes(self):
        self.assertEqual([x["slug"] for x in notes.public_notes([PUBLIC,RELATED,HIDDEN])],
                         ["ask-first","confidence"])
        with self.assertRaises(ValueError):
            notes.public_notes([PUBLIC,{**PUBLIC}])
        with self.assertRaises(ValueError):
            notes.public_notes([{**PUBLIC,"slug":"../bad"}])

    def test_note_detail_bilingual_canonical_and_no_fake_publication(self):
        lookup={x["slug"]:x for x in [PUBLIC,RELATED]}
        en=notes.note_detail(PUBLIC,lookup,PROFILE,"en")
        zh=notes.note_detail(PUBLIC,lookup,PROFILE,"zh")
        self.assertIn('href="https://gule7309.github.io/yuhisang.lo/notes/ask-first/"',en)
        self.assertIn('hreflang="zh-Hant"',en)
        self.assertIn('Working note',en)
        self.assertIn('not a result',en)
        self.assertIn('先問再做',zh)
        self.assertIn('研究問題，不是成果。',zh)
        self.assertNotIn('ScholarlyArticle',en)

    def test_unpublished_links_never_render(self):
        x={**PUBLIC,"related_notes":["confidence","secret","ask-first","confidence"]}
        html=notes.note_detail(x,{"ask-first":x,"confidence":RELATED},PROFILE,"en")
        self.assertIn("/notes/confidence/",html)
        self.assertNotIn("/notes/secret/",html)
        self.assertEqual(html.count("/notes/confidence/"),1)

    def test_notes_have_static_crawlable_archive_and_search(self):
        html=notes.note_index([PUBLIC,RELATED],PROFILE,"en")
        self.assertIn('data-archive-item',html)
        self.assertIn('data-archive-search',html)
        self.assertIn('/notes/ask-first/',html)
        self.assertIn('og:type" content="website"',html)
        self.assertIn('archive-search.js',html)

    def test_escape_note_body_and_disallow_js_links(self):
        bad={**PUBLIC,"body_en":"<script>alert(1)</script>",
             "related_url":"javascript:alert(1)"}
        html=notes.note_detail(bad,{"ask-first":bad},PROFILE,"en")
        self.assertIn("&lt;script&gt;",html)
        self.assertNotIn("<script>alert(1)</script>",html)
        self.assertNotIn('href="javascript:',html)

if __name__=="__main__":
    unittest.main()
