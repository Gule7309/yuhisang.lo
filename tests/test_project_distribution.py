import json
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
import project_distribution as distribution
import build_project_pages as pages

class DistributionTests(unittest.TestCase):
    def setUp(self):
        self.item = {"category": "project", "published": True}
        self.play = "https://play.google.com/store/apps/details?id=com.example.demo"
        self.app = "https://apps.apple.com/tw/app/demo/id123456789"
        self.beta = "https://play.google.com/apps/testing/com.example.demo"
        self.flight = "https://testflight.apple.com/join/AbC123"

    def test_empty_and_private_records_do_not_render(self):
        self.assertEqual(distribution.markup(self.item, "en"), "")
        for item in (dict(self.item, published=False), dict(self.item, category="research")):
            self.assertEqual(distribution.markup(dict(item, play_store_url=self.play), "en"), "")

    def test_platforms_are_independent(self):
        item = dict(self.item, play_store_url=self.play, ios_beta_url=self.flight)
        for lang in ("en", "zh"):
            page = distribution.markup(item, lang)
            self.assertIn(self.play, page)
            self.assertIn(self.flight, page)
            self.assertNotIn("play.google.com/apps/testing", page)
            self.assertNotIn("apps.apple.com", page)
            self.assertEqual(page.count('rel="noopener noreferrer"'), 2)
        self.assertIn("加入 iOS 測試", distribution.markup(item, "zh"))
        self.assertIn("Get on Google Play", distribution.markup(item, "en"))

    def test_correct_channel_urls(self):
        for field, url in (("play_store_url", self.play), ("app_store_url", self.app),
                           ("android_beta_url", self.beta), ("android_beta_download_url", self.play), ("ios_beta_url", self.flight),
                           ("test_group_url", "https://groups.google.com/g/example")):
            self.assertEqual(distribution.public_url(field, url), url)
        for field, url in (("play_store_url", self.beta), ("android_beta_url", self.play),
                           ("app_store_url", self.flight), ("ios_beta_url", self.app),
                           ("play_store_url", "https://play.google.com.evil.example/store/apps/details?id=com.example.demo"),
                           ("test_group_url", "javascript:alert(1)"), ("test_group_url", "mailto:x@example.com"),
                           ("test_group_url", "https://user:secret@example.com/group"),
                           ("test_group_url", "https://[invalid")):
            self.assertEqual(distribution.public_url(field, url), "")

    def test_ordered_beta_and_store_not_mislabeled(self):
        item = dict(self.item, test_group_url="https://groups.google.com/g/example",
                    android_beta_url=self.beta, android_beta_download_url=self.play)
        for lang in ("en", "zh"):
            page = distribution.markup(item, lang)
            self.assertIn("<ol>", page)
            self.assertEqual(page.count("<li>"), 2)
            self.assertLess(page.index("groups.google.com"), page.index(self.beta))
            self.assertLess(page.index(self.beta), page.index(self.play))
            self.assertNotIn("正式下載", page)
            self.assertNotIn("Get on Google Play", page)
        self.assertIn("同一個 Google 帳號", distribution.markup(item, "zh"))
        self.assertIn("same Google account", distribution.markup(item, "en"))

    def test_actual_generator_and_escaping(self):
        works = json.loads((ROOT / "content/works.json").read_text(encoding="utf-8"))
        profile = json.loads((ROOT / "content/profile.json").read_text(encoding="utf-8"))
        pixelfit = next(x for x in works if x["slug"] == "pixelfit")
        fixture = dict(pixelfit, test_group_url="https://example.com/join?a=1&b=2", play_store_url=self.play)
        for lang in ("en", "zh"):
            page = pages.details(fixture, profile, lang)
            self.assertIn('id="project-distribution"', page)
            self.assertIn("a=1&amp;b=2", page)
            self.assertIn(self.play, page)
            empty = dict(pixelfit, **{field: "" for field in distribution.FIELDS})
            self.assertNotIn('id="project-distribution"', pages.details(empty, profile, lang))
