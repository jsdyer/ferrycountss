"""Reproduce the fixed paired-hours feature from the Halifax Transit archive.

The weekly rolling profile remains independent. Save the output to a new file
to review any upstream changes before editing a published story.
"""
from collections import defaultdict
from datetime import date, datetime, timezone
from hashlib import sha256
import json
from refresh import assemble, local, query, SERVICE

START = date(2025, 12, 1)
END = date(2026, 12, 1)
# Projection of all 52,371 source records in the December 23 profile.
PROFILE_SHA = "4e61b5c5b5345c72c7dd491a91d41418b68d818a082120484e5436efe5051ffc"
ROUTES = {"woodside": ("FerryWH", "FerryHW", 7), "alderney": ("FerryDH", "FerryHD", 8)}


def pairs(rows):
    by_route = {}
    for name, (incoming, outgoing, morning) in ROUTES.items():
        observed = defaultdict(lambda: [[], [], [], []])
        for row in rows:
            point = local(row["ROUTE_DATETIME"])
            route, hour = row["ROUTE_NUMBER"], row["ROUTE_HOUR"]
            if point.weekday() > 4 or route not in (incoming, outgoing) or hour not in (morning, 16):
                continue
            count = row["RIDERSHIP_TOTAL"]
            if type(count) is not int or count < 0 or point.hour != hour or not START <= point.date() < END:
                raise ValueError("Unexpected time, date or count")
            slot = (2 if hour == 16 else 0) + (1 if route == outgoing else 0)
            observed[point.date().isoformat()][slot].append((point, row["OBJECTID"], count))
        by_route[name] = [
            [day] + [[r[2] for r in sorted(group)] for group in groups]
            for day, groups in sorted(observed.items())
        ]
    return by_route


def edition(rows, retrieved):
    cells, count, missing = assemble(rows)
    profile = (json.dumps(cells, separators=(",", ":")) + "\n").encode()
    if (count != 52371 or missing or len({r["OBJECTID"] for r in rows}) != count
            or sha256(profile).hexdigest() != PROFILE_SHA):
        raise ValueError("Source no longer matches the reviewed Halifax profile")
    return dict(start=START.isoformat(), end="2026-11-30", retrieved=retrieved,
                source=SERVICE, profileSha256=PROFILE_SHA, routes=pairs(rows))


def fetch():
    # Both boundaries below are local midnight in Atlantic Standard Time.
    period = ("ROUTE_DATETIME >= TIMESTAMP '2025-12-01 04:00:00' AND "
              "ROUTE_DATETIME < TIMESTAMP '2026-12-01 04:00:00'")
    ids = sorted(query(where=period, returnIdsOnly="true")["objectIds"])
    rows = []
    for i in range(0, len(ids), 1800):
        batch = ids[i:i + 1800]
        payload = query(where=f"({period}) AND OBJECTID BETWEEN {batch[0]} AND {batch[-1]}",
                        outFields="OBJECTID,ROUTE_NUMBER,ROUTE_DATETIME,ROUTE_HOUR,RIDERSHIP_TOTAL")
        rows.extend(f["attributes"] for f in payload["features"])
    if (sorted(r["OBJECTID"] for r in rows) != ids
            or sorted(query(where=period, returnIdsOnly="true")["objectIds"]) != ids):
        raise ValueError("Source changed or returned incomplete data")
    return rows


if __name__ == "__main__":
    observations = fetch()
    print(json.dumps(edition(observations, datetime.now(timezone.utc).date().isoformat()),
                     separators=(",", ":")))
