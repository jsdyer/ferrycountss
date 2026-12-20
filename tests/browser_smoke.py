"""Exercise the built starter at a project subpath in Chromium."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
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
    with tempfile.TemporaryDirectory() as temporary:
        shutil.copytree(ROOT / "dist", Path(temporary) / "ferrycountss")
        server = ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=temporary))
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            with sync_playwright() as p:
                browser = p.chromium.launch()
                page = browser.new_page(viewport={"width": 1280, "height": 1000})
                errors = []
                page.on("pageerror", lambda error: errors.append(str(error)))
                page.goto(f"http://127.0.0.1:{server.server_port}/ferrycountss/")
                page.locator("#chart .hour").first.wait_for()
                page.locator("#route").select_option("FerryHW")
                page.locator("#weekday").select_option("work")
                assert "Halifax → Woodside" in page.locator("#finding").inner_text()
                page.locator("#return-leg").click()
                assert page.input_value("#comparison") == "FerryWH"
                page.locator("#swap").click()
                assert page.input_value("#route") == "FerryWH"
                page.locator("#swap").click()
                page.locator('#chart [data-hour="8"]').click()
                page.locator('#chart [data-hour="8"]').press("ArrowRight")
                assert page.input_value("#halifax-hour") == "9"
                assert "route=FerryHW" in page.locator("#halifax-link").get_attribute("href")
                page.locator("#halifax-area summary").first.click()
                assert page.locator("#halifax-area tbody tr").count() == 24
                with page.expect_download() as download:
                    page.locator("#download").click()
                assert download.value.suggested_filename == "halifax-ferry-counts.csv"
                page.screenshot(path=str(screenshots / "desktop.png"), full_page=True)
                page.set_viewport_size({"width": 390, "height": 844})
                assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
                page.screenshot(path=str(screenshots / "mobile.png"), full_page=True)
                # A fixed pair of peaks keeps this check independent of the weekly refresh.
                page.route("**/data/profile.json", lambda route: route.fulfill(json=[
                    ["FerryHD", "2026-01", 0, 0, 362, 1],
                    ["FerryDH", "2026-01", 0, 8, 12, 3],
                ]))
                page.reload()
                page.locator("#chart .hour").first.wait_for()
                page.locator("#weekday").select_option("work")
                assert page.locator("#finding").inner_text() == (
                    "Halifax → Alderney peaked at 00:00, averaging 362 boardings across 1 observed date. "
                    "Alderney → Halifax peaked at 08:00, averaging 4 boardings across 3 observed dates."
                )
                page.select_option("#halifax-hour", "0")
                page.locator("#halifax-picker .lookup").click()
                assert page.locator("#halifax-table tr.selected th").inner_text() == "00:00"
                page.select_option("#halifax-hour", "8")
                readout = page.locator("#halifax-picker .readout").inner_text()
                assert "4 avg · 3 dates" in readout and "No observations" in readout
                page.select_option("#harbour","vancouver")
                page.locator("#splot .spark").first.wait_for()
                assert page.locator("#srows tr").count() == 24
                assert "Southbound peaks at" in page.locator("#speak").inner_text()
                page.select_option("#sseason","Summer")
                assert page.locator("#splot .strip").evaluate_all(
                    """bars => bars.some(bar => bar.getBoundingClientRect().height > 2 &&
                       getComputedStyle(bar).backgroundColor !== 'rgba(0, 0, 0, 0)')"""
                )
                page.select_option("#vancouver-hour", "17")
                page.locator("#vancouver-link").click()
                page.locator("#splot .spark").first.wait_for()
                assert page.input_value("#harbour") == "vancouver"
                assert page.input_value("#vancouver-hour") == "17"
                assert page.input_value("#sseason") == "Summer"
                page.locator("#vancouver-picker .lookup").click()
                assert page.locator("#vancouver-table tr.selected th").inner_text() == "17:00"
                assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
                assert page.locator("#vancouver-area").is_visible()
                assert not page.locator("#halifax-area").is_visible()
                page.select_option("#harbour","halifax")
                assert page.locator("#halifax-area").is_visible()
                assert not errors, errors
                browser.close()
            print("Browser checks passed: project subpath, return trip, 24 hours, table, share links, CSV and mobile layout")
        finally:
            server.shutdown()


if __name__ == "__main__":
    main()
