#!/usr/bin/env python3
"""Build a browser tool using Python's standard library; no network required."""
from html import escape
import json
from pathlib import Path
import re
import shutil
import tempfile
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
SLUG = re.compile(r"[a-z0-9]+(?:-[a-z0-9]+)*")


if __package__:
    from .place_pages import publish_pages
else:
    from place_pages import publish_pages


def metadata(root=ROOT):
    tool = json.loads((root / "tool.json").read_text(encoding="utf-8"))
    required = {"id", "title", "description", "category", "tags", "icon", "url", "source", "hosting", "access", "data_info"}
    if not isinstance(tool, dict) or set(tool) != required:
        raise ValueError("tool.json has missing or unknown fields")
    for key in required - {"tags", "data_info"}:
        if not isinstance(tool[key], str) or not tool[key].strip():
            raise ValueError(f"tool.json: {key} must be a nonempty string")
    if tool["id"] != "seabusclock" or tool["url"] != "/ferrycountss/seabusclock/" or tool["hosting"] != "project":
        raise ValueError("Use the nested SeaBus Clock route and project hosting")
    if not isinstance(tool["tags"], list) or not all(isinstance(t, str) and t.strip() for t in tool["tags"]):
        raise ValueError("tags must be an array of nonempty strings")
    if tool["access"] != "browser":
        raise ValueError("This starter produces an immediately usable browser tool; use access: browser")
    info = tool["data_info"]
    if (not isinstance(info, dict) or info.get("mode") not in ("snapshot", "live", "local", "reference", "mixed")
            or not isinstance(info.get("detail"), str) or not info["detail"].strip()):
        raise ValueError("Describe the tool's inputs for its homepage card in data_info")
    guide = (root / "README.md").read_text(encoding="utf-8")
    begin, end = "<!-- coolcode:guide -->", "<!-- /coolcode:guide -->"
    if guide.count(begin) != 1 or guide.count(end) != 1 or not guide.partition(begin)[2].partition(end)[0].strip() or guide.index(begin) > guide.index(end):
        raise ValueError("Include a practical README note between the coolcode:guide markers")
    source = urlsplit(tool["source"])
    if source.scheme != "https" or not source.hostname or source.username is not None or any(c.isspace() for c in tool["source"]) or "\\" in tool["source"]:
        raise ValueError("source must be an HTTPS URL without credentials or whitespace")
    return tool


def stage_clock(root, stage, shared):
    tool = metadata(root)
    web = root / "web"
    if web.is_symlink() or any(p.is_symlink() for p in web.rglob("*")):
        raise ValueError("web/ must not contain symlinks")
    shutil.copytree(web, stage)
    # The only retained passenger edition is the one Ferry Counts publishes.
    # Keep both compatibility URLs, including the compact status receipt.
    for name in ("seabus.json", "seabus-status.json"):
        source = shared / name
        if source.is_symlink() or not source.is_file() or (stage / "data" / name).exists():
            raise ValueError(f"Expected one shared SeaBus profile file: {name}")
        shutil.copyfile(source, stage / "data" / name)
    validate_sources(stage / "data")
    index = stage / "index.html"
    page = index.read_text(encoding="utf-8")
    for token, key in {"TITLE": "title", "DESCRIPTION": "description", "TOOL_ID": "id", "SOURCE_URL": "source"}.items():
        placeholder = "{{" + token + "}}"
        if placeholder not in page:
            raise ValueError(f"Missing template placeholder: {placeholder}")
        page = page.replace(placeholder, escape(tool[key], quote=True))
    if re.search(r"\{\{[A-Z_]+\}\}", page):
        raise ValueError("Unresolved template placeholder in web/index.html")
    publish_pages(stage, page, tool)


def validate_sources(folder):
    def load(name):
        return json.loads((folder / name).read_text(encoding="utf-8"))

    schedule = load("schedule.json")
    status = load("status.json")
    if any(schedule[key] != status[key] for key in ("retrieved", "start", "end", "version")):
        raise ValueError("Timetable dates disagree with its status")
    terminals = set()
    for date, services in schedule["calendar"].items():
        if not schedule["start"] <= date <= schedule["end"]:
            raise ValueError("Service outside timetable dates")
        for service in services:
            for departure, arrival, terminal in schedule["events"][service]:
                if arrival < departure:
                    raise ValueError("Reversed SeaBus crossing")
                terminals.add(terminal)
    if terminals != {"Waterfront", "Lonsdale Quay"}:
        raise ValueError("Timetable must serve both directions")

    data, summary = load("seabus.json"), load("seabus-status.json")
    records = 0
    for directions in data["entries"].values():
        if set(directions) != {"Southbound", "Northbound"}:
            raise ValueError("Incomplete SeaBus profile")
        records += sum(len(values) for values in directions.values())
    if (not records or records != summary["records"] or data["retrieved"] != summary["retrieved"]
            or str(data["edition"]) != summary["edition"] or str(min(data["years"])) != summary["start"]
            or str(max(data["years"])) != summary["end"]):
        raise ValueError("SeaBus passenger profile disagrees with its status")


def build(root=ROOT):
    output = root / "dist"
    if output.is_symlink():
        raise ValueError("dist must not be a symlink")
    with tempfile.TemporaryDirectory(prefix="coolcode-tool-") as temporary:
        stage = Path(temporary) / "site"
        stage_clock(root, stage, ROOT.parents[1] / "web/data")
        (stage / ".nojekyll").touch()
        if output.exists():
            shutil.rmtree(output)
        shutil.copytree(stage, output)
    print("Built dist/ for seabusclock")


if __name__ == "__main__":
    try:
        build()
    except (OSError, ValueError) as exc:
        raise SystemExit(f"Build failed: {exc}")
