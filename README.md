# Ferry Counts

[Open Ferry Counts](https://coolcode.ca/ferrycountss/) to compare historical passenger boardings on the Halifax–Alderney and Halifax–Woodside ferries in either direction.

<!-- coolcode:guide -->
Split the afternoon crowd between two ferries. Tap a guess or use the slider, then switch hours to see which way people travelled. Try another day, or open the four Halifax Transit counts behind the answer. The game includes 505 weekday comparisons across Woodside and Alderney.
The hourly explorer below compares directions by day and month. Expand the figures for sample sizes or download a CSV. Switch to Vancouver Harbour and pick an hour to see both scheduled crossings. Choose a date and open SeaBus Clock to check the gap after a missed sailing. Historical volumes and the timetable have separate dates.
Choose Alderney and try **From Halifax** or **From Dartmouth** to see the harbour through a ferry window. Switch sides to spot Georges Island and compare the morning and afternoon boardings for that direction.
<!-- /coolcode:guide -->

## Which window should I choose?

[Open Ferry Window](https://coolcode.ca/ferrycountss/ferrywindow/). Leaving Halifax, look left for Purdy’s Wharf and right for Georges Island. Leaving Dartmouth, swap sides. Try the 30-second preview, move the slider or create SRT and WebVTT subtitles for your own video.

[Try November 30, 2026](https://coolcode.ca/ferrycountss/?crossing=alderney&date=2026-11-30#tides). Choose a departure terminal to bring the selected weekday into the guide. Each direction shows recorded boardings during the 8 a.m. and 4 p.m. hours at the departure terminal. These historical totals cover multiple sailings and cannot predict conditions on your trip.

The build derives the guide’s figures from the same four groups of counts used in Ferry Counts. It skips dates missing a group and includes recorded zeroes. The landmark guide uses a fixed 12-minute reference crossing. Its illustrations are independent of the passenger counts.

For offline use, open the new guide URL while online and choose **Save for offline use**. The guide saves its own files only. GPS is optional and coordinates, caption times and video stay on your device. See [Ferry Window sources, instructions and customization](merged/ferrywindow/README.md).

The parent build publishes both Ferry Window and SeaBus Clock. The guide’s original source and tests live in `merged/ferrywindow/` from `jsdyer/ferrywindow` commit `7542d77`. See the combined entry points in `scripts/build.py` and `tests/browser_smoke.py`.

## Split the crowd

[Play Woodside](https://coolcode.ca/ferrycountss/#boats=woodside&view=play) or [inspect the answer](https://coolcode.ca/ferrycountss/#boats=woodside&view=answer). The question covers all reported boardings in the local 4 p.m. hour. Pick a suggested number to reveal the split, or move the slider with a finger or arrow keys and confirm the guess. Select the morning hour to compare. Each figure on deck stands for roughly 5% of that hour’s boardings, rounded to the nearest figure. The counts below the boats are exact. This illustration compares the two directions across all sailings in that hour. It does not show vessel capacity.

**Another day** starts with contrasting examples including the two equal totals on Woodside and a day with the reverse pattern. **Pick a weekday** opens any of the 249 Woodside or 256 Alderney comparisons. Both views use the same fixed [Halifax Transit edition](web/data/tides.json) embedded in the offline build. A choice requires a value in each direction at both hours and at least two afternoon boardings to allow three different guesses. No complete weekday fails this last check in this edition.

**Copy challenge** and **Copy result** share the selected route, day, view and highlighted hour in the URL fragment. Your guesses stay on the page. **See the counts** opens the ordinary comparison with its source links.

## Which way did the crowd go?

[Open the Woodside comparison](https://coolcode.ca/ferrycountss/?crossing=woodside&date=2025-12-03#tides). Switch between combined totals and the direction split. On Woodside, **Equal totals** alternates between two weekdays. **A day in reverse** finds a day when both directions run against the usual pattern. Each stop on the weekday menu has reports for both hours in both directions.

| Route and local date | Hour starting | To Halifax | From Halifax | Combined |
| --- | --- | ---: | ---: | ---: |
| Woodside, Dec 3, 2025 | 7 a.m. | 326 | 64 | 390 |
| Woodside, Dec 3, 2025 | 4 p.m. | 61 | 329 | 390 |
| [Alderney, Nov 30, 2026](https://coolcode.ca/ferrycountss/?crossing=alderney&date=2026-11-30#tides) | 8 a.m. | 239 | 49 | 288 |
| Alderney, Nov 30, 2026 | 4 p.m. | 62 | 226 | 288 |

The comparison covers December 1, 2025 through November 30, 2026. We selected a busy morning hour per route and 4 p.m. on both. More boardings headed towards Halifax in the morning and away in the afternoon on 247 of 249 comparable Woodside weekdays and 251 of 256 at Alderney. Both inequalities must be strict. Each local Monday through Friday with at least one record for each of the four counts qualifies, including holidays with records. Individual departures can still be missing. Recorded zeroes count. We cannot track individuals, infer a reason for an unusual day or confirm that every direction was entered correctly.

The fixed edition preserves these examples as the separate hourly explorer rolls forward. Each row in [the saved counts](web/data/tides.json) holds a service date followed by four arrays of reported counts in time order. The first two cover morning boardings towards Halifax and the opposite direction. The next two cover those directions at 4 p.m. An empty array means no observation. The archive also retains partial dates with at least one report in these windows. The four groups of reported counts and sums appear under **Check the four counts**, with a direct link to the municipal records for the selected day. The source may be revised later.

The December 25, 2026 UTC retrieval reproduced all 4,826 hourly groups of the December 23 profile from 52,371 Halifax Transit records. To check the source again while the period is still available, run `python3 scripts/tides.py > /tmp/ferry-review.json`. It refuses an incomplete or changed profile. Compare the archived routes before publishing any correction. Data provided by Halifax Regional Municipality under the [HRM Open Data Licence](https://data-hrm.hub.arcgis.com/pages/open-data-licence).

## Reading the results

Choose an hour on either chart to see both directions side by side. The arrows on your keyboard and the time selector below the chart also step through the day. **Show this hour in the table** opens the corresponding row. On Halifax routes, **Compare return trip** sets the second direction to the reverse of the first. **Swap directions** exchanges the two selections.

**Link to this view** opens a shareable URL with the harbour, filters and clock hour. The figures reflect the latest available edition when the link is opened. A period that has rolled out of the archive falls back to the default selection. Keep the harbours separate when interpreting the figures because their reporting periods and measures differ.

Pick two directions, a weekday or day group, and a month. The bars compare total reported boardings divided by the number of distinct observed dates for that particular route and clock hour. A date with several departures contributes their combined boardings. Missing hours are excluded and explicit zero counts are retained. Each direction’s highlighted peak shows its average and how many observed dates contributed to it. The table and export include the totals and denominators for every hour. The earliest hour wins ties for the peak. Figures describe historical boarding activity and give no direct measurement of vessel capacity.

## Source and coverage

Halifax Regional Municipality publishes boarding counts, route direction, a timestamp and a clock hour in its [Transit Ferry Passenger Counts table](https://services2.arcgis.com/11XBiaBYA9Ep0yNJ/arcgis/rest/services/Transit_Ferry_Passenger_Counts/FeatureServer/0). The source calls the Alderney terminal Dartmouth. Service dates use America/Halifax and hourly groups use Halifax Transit's reported route hour. Coverage spans the twelve calendar months preceding the month of the newest source record. The final partial month is omitted. Halifax Transit says additions can lag by two to four weeks.

The weekly GitHub Action downloads the full selection, checks record IDs and route coverage, and publishes the resulting profiles. An incomplete retrieval leaves the previous edition available. The app displays the source period and retrieval date. No personal information is collected. All filtering happens in the browser.

## Maintaining this tool

Run `python3 scripts/refresh.py` to update the two JSON files under `web/data/`. Run `node --test tests/*.test.mjs`, `python3 -m unittest discover -s tests`, and `python3 scripts/build.py` for an offline validation and build. CI checks the app at a project subpath on desktop and mobile before publishing. The URL follows the repository’s spelling, `ferrycountss`.

## Vancouver SeaBus

TransLink’s [seasonal performance review](https://www.translink.ca/plans-and-projects/strategies-plans-and-guidelines/managing-the-transit-network) supplies average daily passenger volume for each published hour and direction, shown in Pacific time. Use the harbour selector to see each agency’s own dates and units. No observed-date denominators are published in the SeaBus file. A missing figure is distinct from a reported zero. The monthly refresh checks for the latest edition. Run `python3 scripts/refresh_seabus.py` to update it. [SeaBus Clock](https://coolcode.ca/ferrycountss/seabusclock/) adds the dated timetable.

### SeaBus Clock

[Compare Vancouver passenger volumes](https://coolcode.ca/ferrycountss/?harbour=vancouver), select an hour and choose a timetable date. The scheduled departure cards use that hour in Pacific time for both directions. Each opens the full timetable with the same terminal, time and date. Check the [Waterfront](https://coolcode.ca/ferrycountss/seabusclock/waterfront-to-lonsdale-quay.html) and [Lonsdale Quay](https://coolcode.ca/ferrycountss/seabusclock/lonsdale-quay-to-waterfront.html) examples for a published morning. A historical passenger average cannot predict the load or the operating status of a particular trip.

The [original SeaBus Clock](https://github.com/jsdyer/seabusclock/tree/0d5b91bdf4c02ab471d3367d80b7076631a1e207) is maintained in [merged/seabusclock](merged/seabusclock/). Before combining the jobs, both repositories had byte-identical TSPR collectors, passenger profiles and status files. Both published pairs also matched. The December 4 check covered 697 hourly readings from 2023 to 2025. The single monthly check runs on the third at 10:53 UTC. The build uses `web/data/seabus.json` and `web/data/seabus-status.json` for both the existing Ferry Counts data URLs used by Harbour Now and the corresponding nested Clock URLs. Halifax data paths are unchanged.

The separate daily [TransLink timetable](https://www.translink.ca/about-us/doing-business-with-translink/app-developer-resources/gtfs/gtfs-data) import runs at 08:53 UTC. Use `python3 merged/seabusclock/scripts/refresh.py` to update it locally, optionally with `--feed /path/to/google_transit.zip`. Both directions, calendar exceptions, overnight sailings and missed-sailing gaps use the same dated schedule. The transfer between views uses URL fragments. All schedule choices are processed on this device.

Run `node --test tests/*.test.mjs merged/seabusclock/tests/*.test.mjs`, then run `python3 -m unittest discover -s tests -v` and `python3 -m unittest discover -s merged/seabusclock/tests -v`. Build with `python3 scripts/build.py`. With Chromium and the test dependencies installed, run `python3 tests/browser_smoke.py` and `python3 merged/seabusclock/tests/browser_smoke.py`. Publish reviewed changes to main. The combined Pages workflow checks both tools before deployment.

Route and arrival data used in this product or service is provided by permission of TransLink. TransLink assumes no responsibility for the accuracy or currency of the Data used in this product or service.

<!-- schedule-reliability -->
## Schedule reliability

GitHub Actions schedules refreshes through [refresh-seabus-clock.yml](.github/workflows/refresh-seabus-clock.yml), [refresh-seabus.yml](.github/workflows/refresh-seabus.yml) and [refresh.yml](.github/workflows/refresh.yml). GitHub can disable public schedules after 60 days of inactivity. The weekly [schedule guard](.github/workflows/schedule-guard.yml) asks GitHub to keep the listed workflows and the guard itself enabled. It can restore workflows disabled for inactivity, respects manual disables and never collects data.

The [CoolCode VPS watchdog](https://github.com/jsdyer/jsdyer.github.io/tree/main/services/refresh-watchdog) checks the central registry every five minutes. With GitHub App access, it can request an overdue run through GitHub Actions after a grace period. A dispatch alone does not confirm publication. Compare the [run history](https://github.com/jsdyer/ferrycountss/actions) with the published timestamps in the [target list](https://github.com/jsdyer/jsdyer.github.io/blob/main/services/refresh-watchdog/targets.json).
<!-- /schedule-reliability -->

## Passenger guides

The offline build runs `scripts/crossings.py` on each revision. The guide for Alderney and the one for Woodside compare inbound weekday hours from 06:00–10:59 with returns from 15:00–18:59. The weekend guide compares Saturday and Sunday departures using all hours. SeaBus uses the most recent summer profiles. Each Halifax mean sums boardings and divides by the summed date count for that hour, preserving observed zeroes. Run the commands above after a refresh. To add a guide, extend `ROUTES`, review the day group and windows, update the tests and add its path to the catalogue. Publish on main.
