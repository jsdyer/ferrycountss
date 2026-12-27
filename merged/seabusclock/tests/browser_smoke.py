"""Exercise the built tool at a project subpath in Chromium."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import os
import shutil
import tempfile
import threading
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def main():
    screenshots = ROOT.parents[1] / "browser-checks/seabusclock"
    screenshots.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as temporary:
        shutil.copytree(ROOT.parents[1] / "dist", Path(temporary) / "ferrycountss")
        server = ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=temporary))
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            with sync_playwright() as p:
                browser = p.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
                page = browser.new_page(viewport={"width": 1280, "height": 1000})
                errors = []
                page.on("pageerror", lambda error: errors.append(str(error)))
                page.clock.set_fixed_time("2026-12-17T07:10:00Z")
                page.goto(f"http://127.0.0.1:{server.server_port}/ferrycountss/seabusclock/")
                page.locator("#date[min]").wait_for(state="attached")
                bounds = page.locator("#date").evaluate("el => [el.min, el.max]")
                if bounds[0] <= "2026-12-17" <= bounds[1]:
                    assert page.locator("#date").input_value() == "2026-12-17"
                    assert page.locator("#time").input_value() == "00:10"

                assert page.locator("main section h2").first.inner_text() == "Find a SeaBus crossing"
                page.locator("#splot .spark").first.wait_for()
                assert "peaks at" in page.locator("#speak").inner_text()
                page.select_option("#sday","Sat")
                page.select_option("#terminal","Lonsdale Quay")
                page.locator("#sailrows tr").first.wait_for(state="attached")
                assert "Next scheduled departure" in page.locator("#finding").inner_text()
                stops = page.locator("#finding .crossing-stop")
                assert stops.first.locator("span").inner_text() == "Departs from Lonsdale Quay"
                assert stops.last.locator("span").inner_text() == "Arrives at Waterfront"
                first_sailing = page.locator("#sailrows tr").first
                assert stops.first.locator("strong").inner_text() == first_sailing.locator("th").text_content()
                assert stops.last.locator("strong").inner_text() == first_sailing.locator("td").first.text_content()
                assert page.locator("#date").input_value() in page.locator("#finding").inner_text()
                assert page.locator("#srows tr").count() == 24
                page.screenshot(path=str(screenshots / "desktop.png"), full_page=True)
                page.set_viewport_size({"width": 390, "height": 844})
                assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
                page.screenshot(path=str(screenshots / "mobile.png"), full_page=True)
                page.set_viewport_size({"width": 320, "height": 700})
                assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
                assert not errors, errors
                for slug,terminal in [('waterfront-to-lonsdale-quay','Waterfront'),('lonsdale-quay-to-waterfront','Lonsdale Quay')]:
                    page.goto(f'http://127.0.0.1:{server.server_port}/ferrycountss/seabusclock/{slug}.html')
                    page.locator('#sailrows tr').first.wait_for(state='attached')
                    assert page.locator('#terminal').input_value() == terminal
                    assert page.locator('#date').input_value() == page.locator('body').get_attribute('data-schedule-date')
                    assert page.locator('#time').input_value() == '08:00'
                    assert 'Next scheduled departure' in page.locator('#finding').inner_text()
                    assert page.locator('.place-evidence li').count() >= 1
                    assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
                browser.close()
            print("Browser checks passed: source data, filters and mobile layout")
        finally:
            server.shutdown()


if __name__ == "__main__":
    main()
