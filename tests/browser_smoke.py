"""Exercise the built starter at a project subpath in Chromium."""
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
    screenshots = ROOT / "browser-checks"
    screenshots.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory() as temporary:
        shutil.copytree(ROOT / "dist", Path(temporary) / "ferrycountss")
        server = ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=temporary))
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            with sync_playwright() as p:
                browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'))
                page = browser.new_page(viewport={"width": 1280, "height": 1000})
                errors = []
                page.on("pageerror", lambda error: errors.append(str(error)))
                home = f"http://127.0.0.1:{server.server_port}/ferrycountss/"
                page.set_viewport_size({"width": 320, "height": 568})
                page.goto(home)
                page.locator("#boat-picks button").first.wait_for()
                assert page.locator("#boat-picks button").all_text_contents() == ["61", "195", "326"]
                assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
                assert page.evaluate("document.querySelector('#boat-picks').getBoundingClientRect().bottom <= innerHeight")
                page.screenshot(path=str(screenshots / "guess.png"))
                page.locator("#boat-picks button").first.click()
                assert "Exactly right!" in page.inner_text("#boat-takeaway")
                assert "61 to Halifax" in page.inner_text("#boat-result")
                assert page.url == home + "#boats=woodside&view=answer"
                page.locator("#boat-bars button").first.click()
                page.reload()
                assert page.inner_text("#boat-left") == "326"
                assert page.inner_text("#boat-right") == "64"
                page.click("#boat-again")
                page.locator("#boat-slide").press("ArrowRight")
                assert page.inner_text("#boat-left") == "196"
                page.locator("#boat-slide").press("Enter")
                assert "Off by 135" in page.inner_text("#boat-takeaway")
                page.click("#boat-next")
                assert "Alderney" in page.text_content("#boat-date")
                page.click("#boat-choose summary")
                page.select_option("#boat-day", "2026-07-01")
                page.click("#boat-play")
                assert "2,239" in page.inner_text("#boat-prompt")
                page.locator("#boat-picks button").last.click()
                assert "1,119 to Halifax" in page.inner_text("#boat-result")
                assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
                page.click("#boat-open")
                page.locator("#tides-play").wait_for()
                assert page.input_value("#tides-day") == "2026-07-01"
                assert page.locator("#boats").is_hidden()
                page.click("#tides-play")
                page.locator("#boat-picks button").first.wait_for()
                assert page.input_value("#boat-day") == "2026-07-01"
                page.set_viewport_size({"width": 1280, "height": 1000})
                page.goto(home + "#boats=woodside&view=play")
                page.locator("#boat-picks button").first.wait_for()
                assert "390" in page.inner_text("#boat-prompt")
                page.locator("#chart .hour").first.wait_for()
                page.wait_for_selector("#tides-result:not(:empty)")
                assert "83.6% to 15.6%" in page.inner_text("#tides-result")
                assert "247 of 249" in page.inner_text("#tides-pattern")
                page.click("#tides-details summary")
                assert "42 + 64 + 109 + 111 = 326" in page.inner_text("#tides-math")
                page.click("#tides-details summary")
                page.click("#tides-equal")
                assert page.input_value("#tides-day") == "2026-10-09"
                page.click("#tides-reverse")
                assert page.input_value("#tides-day") == "2026-06-16"
                assert "other way" in page.inner_text("#tides-pattern")
                page.select_option("#tides-route", "alderney")
                assert "251 of 256" in page.inner_text("#tides-pattern")
                page.locator("#tides-total").press("Enter")
                assert "288 boardings" in page.inner_text("#tides-result")
                page.click("#tides-link")
                page.wait_for_selector("#tides-result:not(:empty)")
                assert page.input_value("#tides-day") == "2026-11-30"
                assert page.get_attribute("#tides-total", "aria-pressed") == "true"
                assert page.locator(".cross-all").count() == 2
                page.set_viewport_size({"width": 320, "height": 750})
                page.locator("#tides-split").press("Space")
                assert page.locator(".cross-half").count() == 2
                page.select_option("#tides-route", "woodside")
                page.select_option("#tides-day", "2025-12-03")
                assert "326" in page.inner_text("#tides-hours")
                assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
                assert page.get_attribute("#tides-link","href") == "?crossing=woodside&date=2025-12-03#tides"
                page.set_viewport_size({"width": 1280, "height": 1000})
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
                page.locator("#halifax-table summary").click()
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
                # Both directions should open at the selected hour without sending
                # schedule choices in a request or changing the profile edition.
                page.locator("#clock-legs a").first.wait_for()
                page.select_option("#sday", "Sat")
                for index, terminal in enumerate(("Lonsdale Quay", "Waterfront")):
                    departure = page.locator("#clock-legs strong").nth(index).inner_text().split(" → ")[0]
                    day = page.input_value("#clock-day")
                    assert "17:00" in page.inner_text("#clock-heading")
                    assert "minutes later" in page.locator("#clock-legs div").nth(index).inner_text()
                    page.locator("#clock-legs a").nth(index).click()
                    page.locator("#sailrows tr").first.wait_for(state="attached")
                    assert "/ferrycountss/seabusclock/#terminal=" in page.url
                    assert page.input_value("#date") == day
                    assert page.input_value("#terminal") == terminal
                    assert page.input_value("#time") == "17:00"
                    assert page.input_value("#sseason") == "Summer"
                    assert page.input_value("#sday") == "Sat"
                    assert departure == page.locator("#finding .crossing-stop strong").first.inner_text()
                    page.locator("#compare-hour").click()
                    page.locator("#clock-legs a").first.wait_for()
                    page.locator("#splot .spark").first.wait_for()
                    assert page.input_value("#harbour") == "vancouver"
                    assert page.input_value("#sseason") == "Summer"
                    assert page.input_value("#sday") == "Sat"
                    assert page.input_value("#vancouver-hour") == "17"
                page.set_viewport_size({"width": 320, "height": 740})
                assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
                page.select_option("#harbour","halifax")
                assert page.locator("#halifax-area").is_visible()
                for width in (320, 1240):
                    page.set_viewport_size({"width": width, "height": 810})
                    base = f"http://127.0.0.1:{server.server_port}/ferrycountss/"
                    page.goto(base)
                    page.wait_for_selector("#tides-result:not(:empty)")
                    assert not page.locator("#tides-window").is_visible()
                    page.select_option("#tides-route", "alderney")
                    page.click("#tides-alderney")
                    page.wait_for_selector("#boardings")
                    assert page.inner_text("#start") == "Alderney"
                    assert page.inner_text("#counts-am") == "239"
                    assert page.inner_text("#counts-pm") == "62"
                    page.click("input[value=halifax] + span")
                    assert page.inner_text("#counts-am") == "49"
                    assert page.inner_text("#counts-pm") == "226"
                    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
                    page.click("#counts-back")
                    page.wait_for_selector("#tides-result:not(:empty)")
                    assert page.input_value("#tides-day") == "2026-11-30"
                    page.select_option("#tides-day", index=0)
                    date = page.input_value("#tides-day")
                    page.click("#tides-halifax")
                    page.wait_for_selector("#boardings")
                    assert page.inner_text("#start") == "Halifax"
                    page.click("#counts-home")
                    page.wait_for_selector("#tides-result:not(:empty)")
                    assert page.input_value("#tides-route") == "alderney"
                    assert page.input_value("#tides-day") == date
                    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
                assert not errors, errors
                browser.close()
            print("Browser checks passed: project subpath, return trip, 24 hours, table, share links, CSV and mobile layout")
        finally:
            server.shutdown()


if __name__ == "__main__":
    main()
