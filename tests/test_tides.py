from datetime import datetime
from pathlib import Path
import sys
import unittest
from zoneinfo import ZoneInfo

sys.path.insert(0, str(Path(__file__).resolve().parents[1]/"scripts"))
from tides import pairs, edition


def row(hour, route, count, day=3, minute=7):
    dt = datetime(2025, 12, day, hour, minute, tzinfo=ZoneInfo("America/Halifax"))
    return dict(OBJECTID=minute, ROUTE_DATETIME=int(dt.timestamp()*1000),
                ROUTE_HOUR=hour, ROUTE_NUMBER="Ferry"+route, RIDERSHIP_TOTAL=count)


class Tides(unittest.TestCase):
    def test_days_and_route_specific_windows(self):
        inputs = [row(7, "WH", 2, minute=22), row(7, "WH", 1), row(7, "HW", 0),
                  row(8, "WH", 10), row(8, "DH", 9), row(16, "HD", 15),
                  row(7, "WH", 42, day=6), row(7, "DH", 28)]
        self.assertEqual(pairs(inputs), {
            "woodside": [["2025-12-03", [1, 2], [0], [], []]],
            "alderney": [["2025-12-03", [9], [], [], [15]]],
        })

    def test_do_not_publish_incomplete_or_invalid_source(self):
        with self.assertRaises(ValueError):
            edition([row(7, "WH", 2)], "2026-12-25")
        for invalid in (3.7, -1, None):
            with self.assertRaises(ValueError):
                pairs([row(7, "WH", invalid)])
