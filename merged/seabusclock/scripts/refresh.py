"""Extract scheduled service from the agency feed and preserve date exceptions."""
import argparse
import csv
from collections import defaultdict
from datetime import datetime, timedelta, timezone
from io import BytesIO, TextIOWrapper
import json
from pathlib import Path
from urllib.request import urlopen
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
URL = "https://gtfs-static.translink.ca/gtfs/google_transit.zip"

def rows(archive, name):
    with archive.open(name + ".txt") as stream:
        yield from csv.DictReader(TextIOWrapper(stream, encoding="utf-8-sig"))

def minute(value):
    h, m, s = map(int, value.split(":"))
    if s != 0:
        raise ValueError("Schedule gained sub-minute times")
    return h * 60 + m

def optional_rows(archive, name):
    if name + ".txt" in archive.namelist():
        yield from rows(archive, name)


def gtfs_date(value):
    if len(value) != 8 or not value.isdecimal():
        raise ValueError(f"Invalid GTFS date: {value!r}")
    return datetime.strptime(value, "%Y%m%d").date()


def calendar(archive, active):
    # Merged TransLink timetables can omit feed_info and span several signups.
    feed = next(optional_rows(archive, "feed_info"), {})
    services = defaultdict(set)
    for row in optional_rows(archive, "calendar"):
        service = row["service_id"]
        if service not in active:
            continue
        low, high = gtfs_date(row["start_date"]), gtfs_date(row["end_date"])
        if high < low:
            raise ValueError("Reversed GTFS calendar range")
        for offset in range((high - low).days + 1):
            day = low + timedelta(days=offset)
            if row[day.strftime("%A").lower()] == "1":
                services[day].add(service)
    for row in optional_rows(archive, "calendar_dates"):
        day = gtfs_date(row["date"])
        service = row["service_id"]
        if row["exception_type"] not in ("1", "2"):
            raise ValueError("Unknown GTFS service exception")
        if service not in active:
            continue
        if row["exception_type"] == "1":
            services[day].add(service)
        else:
            services[day].discard(service)

    # Infer only missing bounds, after applying holiday additions and removals.
    dates = [day for day, ids in services.items() if ids]
    if not dates:
        raise ValueError("No matching scheduled service")
    start = gtfs_date(feed["feed_start_date"]) if feed.get("feed_start_date") else min(dates)
    end = gtfs_date(feed["feed_end_date"]) if feed.get("feed_end_date") else max(dates)
    if not any(start <= day <= end for day in dates):
        raise ValueError("No matching scheduled service in GTFS feed range")
    result = {}
    for offset in range((end - start).days + 1):
        day = start + timedelta(days=offset)
        result[day.isoformat()] = sorted(services[day])
    return dict(calendar=result, start=start.isoformat(), end=end.isoformat(),
                version=feed.get("feed_version") or "unversioned")


def snapshot(archive):
    data = extract(archive)
    data.update(calendar(archive, data["events"]),
                retrieved=datetime.now(timezone.utc).date().isoformat(), source=URL)
    return data

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--feed",type=Path,help="Existing official GTFS ZIP for offline validation")
    args = parser.parse_args()
    raw = args.feed.read_bytes() if args.feed else urlopen(URL,timeout=100).read()
    with ZipFile(BytesIO(raw)) as archive:
        data = snapshot(archive)
    output = ROOT/"web/data"
    output.mkdir(parents=True,exist_ok=True)
    for file,obj in [("schedule",data),("status",{k:data[k] for k in ("start","end","version","retrieved")})]:
        stage = output/(file+".tmp")
        stage.write_text(json.dumps(obj,ensure_ascii=False,separators=(",",":"))+"\n")
        stage.replace(output/(file+".json"))

def extract(archive):
    route_ids = {r["route_id"] for r in rows(archive,"routes") if r["route_type"]=="4" and "seabus" in r["route_long_name"].lower()}
    trips = {r["trip_id"]:r for r in rows(archive,"trips") if r["route_id"] in route_ids}
    stops = {r["stop_id"]:r["stop_name"] for r in rows(archive,"stops")}
    crossings = defaultdict(list)
    for row in rows(archive,"stop_times"):
        if row["trip_id"] in trips:
            crossings[row["trip_id"]].append(row)
    events = defaultdict(list)
    names = set()
    for trip,items in crossings.items():
        dep,arr = sorted(items,key=lambda r:int(r["stop_sequence"]))
        origin = stops[dep["stop_id"]]
        terminal = next((term for term in ["Waterfront","Lonsdale Quay"] if term.lower() in origin.lower()),None)
        if not terminal:
            raise ValueError("Unknown SeaBus terminal: "+origin)
        names.add(terminal)
        events[trips[trip]["service_id"]].append([minute(dep["departure_time"]), minute(arr["arrival_time"]),terminal])
    if len(names)!=2: raise ValueError("Missing SeaBus direction")
    return {"events":{k:sorted(v) for k,v in events.items()}}

if __name__ == "__main__":
    main()
