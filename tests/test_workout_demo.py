import json
import sys
import unittest
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
import workout_demo
import build_project_pages

class WorkoutDemoTests(unittest.TestCase):
    def test_bilingual_fallback_and_scope(self):
        works = json.loads((ROOT / "content/works.json").read_text(encoding="utf-8"))
        profile = json.loads((ROOT / "content/profile.json").read_text(encoding="utf-8"))
        pixelfit = next(x for x in works if x["slug"] == "pixelfit")
        other = next(x for x in works if x["category"] == "project" and x["slug"] != "pixelfit" and x.get("published"))
        for lang in ("en", "zh"):
            page = build_project_pages.details(pixelfit, profile, lang)
            self.assertIn('data-workout-demo', page)
            self.assertIn('data-demo-controls hidden', page)
            self.assertIn(workout_demo.LABELS[lang]["disclaimer"], page)
            self.assertIn('/yuhisang.lo/workout-demo.js', page)
            self.assertEqual(page.count('data-action="submit"'), 1)
            self.assertNotIn('data-workout-demo', build_project_pages.details(other, profile, lang))
            self.assertNotIn('data-workout-demo', build_project_pages.details(dict(pixelfit, published=False), profile, lang))
