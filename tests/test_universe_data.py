import importlib.util
import unittest
from pathlib import Path
import json

ROOT=Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location("universe_export", ROOT/"scripts/build_universe_data.py")
module=importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)

class UniverseDataTests(unittest.TestCase):
    def test_export_matches_published_sources_and_routes(self):
        read=lambda n:json.loads((ROOT/"content"/(n+".json")).read_text())
        actual=module.build(read("profile"),read("works"),read("writing"),read("universe"))
        self.assertEqual(actual,read("universe-data"))
        self.assertEqual(len(actual["planets"]),1+sum(w.get("published") is True for w in read("works"))+
                         sum(w.get("published") is True for w in read("writing")))
        for planet in actual["planets"]:
            self.assertTrue(planet["title_en"])
            self.assertTrue(planet["title_zh"])
            self.assertTrue(planet["url_en"].startswith("../"))
            self.assertNotIn("visits",planet)

    def test_hidden_work_cannot_leak_via_relations(self):
        work={"slug":"private","published":False,"category":"research","title_en":"Hidden"}
        config={"relations":[{"from":"home","to":"private","reason_en":"x","reason_zh":"x"}]}
        data=module.build({},[work],[],config)
        self.assertEqual(data["relations"],[])
        self.assertEqual([p["slug"] for p in data["planets"]],["home"])

    def test_missing_or_duplicate_relationship_reason_is_rejected(self):
        with self.assertRaises(ValueError):
            module.build({},[],[],{"relations":[{"from":"home","to":"home"}]})

    def test_insecure_statistics_endpoint_rejected(self):
        with self.assertRaises(ValueError):
            module.build({},[],[],{"metrics_endpoint":"http://tracker.example"})

    def test_regular_pages_have_direct_world_entry(self):
        for path,slug in [("research/authority-aware-agents/","authority-aware-agents"),
                          ("projects/pixelfit/","pixelfit"),("notes/asking-before-acting/","idea-asking-before-acting")]:
            page=(ROOT/path/"index.html").read_text()
            self.assertIn("/universe/#planet="+slug,page)
            self.assertNotIn("three.module",page)

if __name__=="__main__":
    unittest.main()
