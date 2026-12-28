import json
from pathlib import Path
import shutil
import sys
import tempfile
import unittest
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from build import ROOT, build, metadata


class BuildTests(unittest.TestCase):
    def setUp(self):
        self.temporary = tempfile.TemporaryDirectory()
        self.addCleanup(self.temporary.cleanup)
        self.root = Path(self.temporary.name)
        shutil.copytree(ROOT / "web", self.root / "web")
        shutil.copytree(ROOT / "merged", self.root / "merged",
                        ignore=shutil.ignore_patterns("dist", "browser-checks", "__pycache__"))
        shutil.copyfile(ROOT / "tool.json", self.root / "tool.json")
        shutil.copyfile(ROOT / "README.md", self.root / "README.md")

    def edit(self, **changes):
        tool = json.loads((self.root / "tool.json").read_text())
        tool.update(changes)
        (self.root / "tool.json").write_text(json.dumps(tool))

    def test_build_is_scoped_to_web_and_escapes_metadata(self):
        (self.root / "private.txt").write_text("must not publish")
        self.edit(title='<img src=x onerror="bad()">')
        build(self.root)
        page = (self.root / "dist/index.html").read_text()
        self.assertIn('&lt;img', page)
        self.assertNotIn('<img', page)
        self.assertNotIn('{{', page)
        self.assertIn('href="./style.css"', page)
        embedded = page.split('id="boat-archive">')[1].split('</script>')[0]
        self.assertEqual(json.loads(embedded), json.loads((self.root / "web/data/tides.json").read_text()))
        self.assertFalse((self.root / "dist/private.txt").exists())
        self.assertTrue((self.root / "dist/.nojekyll").exists())

    def test_both_seabus_addresses_publish_one_verified_edition(self):
        build(self.root)
        output = self.root / "dist"
        clock = output / "seabusclock"
        for filename in ("seabus.json", "seabus-status.json"):
            self.assertEqual((clock / "data" / filename).read_bytes(), (output / "data" / filename).read_bytes())
        for page in ("index.html", "waterfront-to-lonsdale-quay.html", "lonsdale-quay-to-waterfront.html"):
            text = (clock / page).read_text()
            url = "https://coolcode.ca/ferrycountss/seabusclock/" + page.removesuffix("index.html")
            self.assertIn(f'rel="canonical" href="{url}"', text)
            self.assertEqual(text.count("/assets/tool-metrics.js"), 1)
            self.assertIn('data-tool="seabusclock"', text)
        before = (clock / "data/seabus-status.json").read_bytes()
        summary = json.loads(before)
        summary["records"] -= 1
        (self.root / "web/data/seabus-status.json").write_text(json.dumps(summary))
        with self.assertRaisesRegex(ValueError, "passenger profile disagrees"):
            build(self.root)
        self.assertEqual((clock / "data/seabus-status.json").read_bytes(), before)

    def test_guide_shares_all_and_only_paired_alderney_days(self):
        build(self.root)
        output = self.root / "dist"
        guide = output / "ferrywindow"
        html = (guide / "index.html").read_text()
        self.assertIn('rel="canonical" href="https://coolcode.ca/ferrycountss/ferrywindow/"', html)
        self.assertIn('data-tool-id="ferrywindow"', html)
        self.assertEqual(html.count("/assets/tool-metrics.js"), 1)
        self.assertIn("jsdyer/ferrycountss/tree/main/merged/ferrywindow", html)
        expected = {day: list(map(sum, groups)) for day, *groups in
                    json.loads((output / "data/tides.json").read_text())["routes"]["alderney"] if all(groups)}
        self.assertEqual(json.loads(html.split('id="alderney-days">')[1].split("</script>")[0]), expected)
        self.assertEqual(expected["2026-11-30"], [239, 49, 62, 226])
        self.assertNotIn("__ASSET_VERSION__", (guide / "offline.js").read_text())

    def test_url_matches_tool_id(self):
        self.edit(url="/different/")
        with self.assertRaises(ValueError): metadata(self.root)

    def test_requires_a_source_sentence_and_a_guide_note(self):
        (self.root / "README.md").write_text("# A tool")
        with self.assertRaisesRegex(ValueError, "README note"):
            metadata(self.root)
        self.edit(data_info={"mode": "local", "detail": ""})
        with self.assertRaisesRegex(ValueError, "homepage card"):
            metadata(self.root)

    def test_browser_access_is_explicit(self):
        self.edit(access="install")
        with self.assertRaisesRegex(ValueError, "immediately usable"):
            metadata(self.root)

    def test_failed_build_keeps_existing_output(self):
        build(self.root)
        existing = (self.root / "dist/index.html").read_bytes()
        self.edit(source="javascript:bad()")
        with self.assertRaises(ValueError): build(self.root)
        self.assertEqual((self.root / "dist/index.html").read_bytes(), existing)


if __name__ == "__main__": unittest.main()
