"""Run the built guide under a project path. All position fixes are simulated."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
from pathlib import Path
import shutil
import tempfile
import threading
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def main():
    screenshots = ROOT / "browser-checks"
    screenshots.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory() as temp:
        combined = ROOT.parents[1] / "dist" / "ferrywindow"
        source = combined if ROOT.parent.name == "merged" else ROOT / "dist"
        path = "ferrycountss/ferrywindow" if source == combined else "ferrywindow"
        shutil.copytree(source, Path(temp) / path)
        assets = Path(temp) / "assets"
        assets.mkdir()
        (assets / "tool-metrics.js").write_text("// optional shared tools")
        server = ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=temp))
        threading.Thread(target=server.serve_forever, daemon=True).start()
        url = f"http://127.0.0.1:{server.server_port}/{path}/"
        try:
            with sync_playwright() as p:
                browser = p.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),
                                            args=["--no-proxy-server"])
                ctx = browser.new_context(viewport={"width": 1280, "height": 970},
                                          permissions=["geolocation"],
                                          geolocation={"latitude": 44.656892,
                                                       "longitude": -63.5706245, "accuracy": 3})
                page = ctx.new_page()
                errors = []
                page.on("pageerror", lambda error: errors.append(str(error)))
                page.goto(url)
                page.wait_for_selector("#places button")
                assert page.inner_text("#sight") == "Historic Properties"
                initial = page.locator("#boat").bounding_box()["x"]
                page.screenshot(path=screenshots / "desktop.png", full_page=True)
                page.locator("#progress").press("End")
                assert page.inner_text("#sight") == "Alderney Landing"
                assert page.locator("#boat").bounding_box()["x"] > initial + 300
                page.click("#prev")
                assert page.inner_text("#sight") == "Macdonald Bridge"
                page.click("input[value=alderney] + span")
                assert page.inner_text("#sight") == "Ferry Terminal Park"
                page.click("input[value=right] + span")
                assert page.inner_text("#sight") == "Alderney Landing"
                page.click("#demo")
                page.wait_for_function("document.querySelector('#progress').valueAsNumber > 2")
                page.click("#demo")
                assert page.inner_text("#mode").startswith("Paused")
                page.click("#reset")
                page.click("#clock")
                page.wait_for_function("document.querySelector('#progress').valueAsNumber > 0")
                page.click("#clock")
                page.click("#gps")
                page.wait_for_function("document.querySelector('#percent').textContent === '50%'")
                assert page.inner_text("#sight") == "Halifax Dockyard"
                page.click("#gps")
                ctx.set_geolocation({"latitude": 49.25, "longitude": -123.1})
                page.click("#gps")
                page.wait_for_function("document.querySelector('#status').textContent.includes('Outside')")
                assert page.inner_text("#gps") == "Use GPS"
                page.set_viewport_size({"width": 390, "height": 844})
                page.goto(url)
                page.click("input[value=right] + span")
                page.locator("#places button").nth(1).click()
                assert page.inner_text("#sight") == "Georges Island"
                assert page.locator("#sight").bounding_box()["y"] < 844
                page.screenshot(path=screenshots / "mobile.png", full_page=True)
                page.fill("#duration", "bad")
                assert page.is_disabled("[data-format=srt]")
                page.fill("#duration", "02:00")
                second = page.locator("#cues input").nth(1)
                assert second.input_value() == "00:30"
                second.fill("00:01")
                assert page.is_disabled("[data-format=vtt]")
                second.fill("00:25")
                page.click("input[value=left] + span")
                page.click("input[value=right] + span")
                assert second.input_value() == "00:25"
                for fmt, sep in (("srt", ","), ("vtt", ".")):
                    with page.expect_download() as file:
                        page.click(f"[data-format={fmt}]")
                    assert file.value.suggested_filename == "ferry-halifax-right." + fmt
                    result = file.value.path().read_text()
                    assert "Georges Island" in result and f"00:00:25{sep}000" in result
                page.click('a[href="#sources"]')
                assert page.locator("#sources").evaluate("node => node.open")
                for width in [320, 360, 420, 512, 760, 940, 1280]:
                    page.set_viewport_size({"width": width, "height": 880})
                    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), width
                page.emulate_media(media="print")
                assert not page.locator("#demo").is_visible()
                page.emulate_media(media="screen")
                page.click("#offline")
                page.wait_for_function("document.querySelector('#offlineStatus').textContent.startsWith('Saved.')")
                ctx.set_offline(True)
                offline = ctx.new_page()
                offline.goto(url)
                offline.click("#next")
                assert offline.inner_text("#sight") == "Purdy’s Wharf"
                assert offline.evaluate("document.getElementById('places').querySelector('use').getBBox().width > 0")
                assert not errors, errors
                browser.close()
            print("Browser checks passed for guide, controls, GPS, subtitles, print and offline replay")
        finally:
            server.shutdown()
            server.server_close()


if __name__ == "__main__":
    main()
