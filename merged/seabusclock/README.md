# SeaBus Clock

[Open SeaBus Clock](https://coolcode.ca/ferrycountss/seabusclock/) to find the busiest SeaBus hours by direction and see the scheduled gap between sailings.

<!-- coolcode:guide -->
Compare fall weekday volumes in each direction, then select a terminal and service date to see the scheduled wait after a missed sailing.
The opening service date follows Vancouver local time, even if you are travelling.
<!-- /coolcode:guide -->

The timetable uses [B.C. Pacific time](https://news.gov.bc.ca/releases/2026CITZ0009-001073). Since March 8, 2026 at 10:00 UTC, Vancouver stays on UTC−7 through winter. The browser applies this offset even with older time zone data. Earlier instants use the historical America/Vancouver rules. Published schedule times are already local and stay unchanged.

Direct examples

- [Waterfront to Lonsdale Quay SeaBus Schedule](https://coolcode.ca/ferrycountss/seabusclock/waterfront-to-lonsdale-quay.html)
- [Lonsdale Quay to Waterfront SeaBus Schedule](https://coolcode.ca/ferrycountss/seabusclock/lonsdale-quay-to-waterfront.html)

## Reading the records

The hourly profile uses AvgDailyVolume from the newest TSPR seasonal SeaBus hourly CSV. A missing hour remains missing. The schedule uses GTFS route type 4 and the SeaBus route name, both terminal stop times, weekly calendars and holiday exceptions. After-midnight times use the original service date and appear on the corresponding civil date. The first next-day sailing and its following gap are included in late-night searches. The planner starts at the current Vancouver time when today is inside the retrieved timetable. Outside that range it shows 08:00 on the closest covered date. The two direction examples open at 08:00 on their published example date. Service disruptions and vehicle positions are outside this schedule. The seasonal averages are historical and independent of the sailing date selected.

## Sources and maintenance

[TransLink performance review](https://www.translink.ca/plans-and-projects/strategies-plans-and-guidelines/managing-the-transit-network) and [static schedule and terms](https://www.translink.ca/about-us/doing-business-with-translink/app-developer-resources/gtfs/gtfs-data). The published snapshot includes retrieval dates in UTC and its source coverage. The page filters the downloaded data on the device and does not transmit selections.

From this directory, run `python3 scripts/refresh.py` for the timetable. The original `python3 scripts/refresh_profile.py` command delegates to the single monthly collector in Ferry Counts. Both views publish the same passenger edition at their respective data URLs. Automatic updates validate before publishing. Run `node --test tests/*.test.mjs`, `python3 -m unittest discover -s tests -v` and `python3 scripts/build.py`.

To replay an official GTFS download locally, run `python3 scripts/refresh.py --feed /path/to/google_transit.zip`. The importer respects the date limits in `feed_info.txt` when supplied. For merged timetables without those limits, it uses the first and last matching service dates across all periods after applying exceptions. Days without service inside that range stay empty. A missing feed version appears as `unversioned` in the data.

Route and arrival data used in this product or service is provided by permission of TransLink. TransLink assumes no responsibility for the accuracy or currency of the Data used in this product or service.

<!-- schedule-reliability -->
## Schedule reliability

GitHub Actions schedules refreshes through [refresh-seabus.yml](../../.github/workflows/refresh-seabus.yml) and [refresh-seabus-clock.yml](../../.github/workflows/refresh-seabus-clock.yml). GitHub can disable public schedules after 60 days of inactivity. The weekly [schedule guard](../../.github/workflows/schedule-guard.yml) asks GitHub to keep the listed workflows and the guard itself enabled. It can restore workflows disabled for inactivity, respects manual disables and never collects data.

The [CoolCode VPS watchdog](https://github.com/jsdyer/jsdyer.github.io/tree/main/services/refresh-watchdog) checks the central registry every five minutes. With GitHub App access, it can request an overdue run through GitHub Actions after a grace period. A dispatch alone does not confirm publication. Compare the [run history](https://github.com/jsdyer/ferrycountss/actions) with the published timestamps in the [target list](https://github.com/jsdyer/jsdyer.github.io/blob/main/services/refresh-watchdog/targets.json).
<!-- /schedule-reliability -->
