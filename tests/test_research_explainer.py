import sys
import unittest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import research_explainer as explainer

class ResearchExplainerTests(unittest.TestCase):
    def test_bilingual_static_fallback(self):
        for lang in ("en", "zh"):
            html = explainer.markup(lang)
            self.assertIn('data-explainer-controls hidden', html)
            for action in explainer.ACTIONS:
                self.assertIn(f'data-decision="{action}"', html)
            self.assertIn(explainer.LABELS[lang]["disclaimer"], html)
            self.assertEqual(html.count("<select "), 3)
            self.assertIn('aria-live="polite"', html)
    def test_assets(self):
        self.assertIn('/yuhisang.lo/research-explainer.js', explainer.head('/yuhisang.lo'))
