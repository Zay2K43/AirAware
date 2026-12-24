"""NOAA's archived ozone forecasts, as a parent would have had them at 6:45 am. Research only.

Usage:
  python noaa_archive.py collect          March to November 2026, at the area points and monitors
  python noaa_archive.py compare FOLDER   archive against what our recorder saved from the live service
"""
import csv
import json
import re
import struct
import sys
import time
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from zoneinfo import ZoneInfo

import eccodes

BUCKET = "https://noaa-nws-naqfc-pds.s3.amazonaws.com"
# The run a parent would have had at 6:45 am. Change after research/recorder/REPORT.md exists.
RUN = {"days_before": 1, "hour_utc": 12}
HERE = Path(__file__).parent
ROOT = HERE.parent.parent
HOUSTON = ZoneInfo("America/Chicago")


def run_for(day: date) -> datetime:
    before = day - timedelta(days=RUN["days_before"])
    return datetime(before.year, before.month, before.day, RUN["hour_utc"], tzinfo=timezone.utc)


def wanted_hours(day: date) -> list[datetime]:
    """Start of every hour from 6 am to 8 pm in Houston, in UTC."""
    return [datetime(day.year, day.month, day.day, h, tzinfo=HOUSTON).astimezone(timezone.utc) for h in range(6, 20)]


def places() -> dict[str, tuple[float, float]]:
    areas = json.loads((ROOT / "config" / "areas.json").read_text())
    monitors = json.loads((HERE / "monitors.json").read_text())
    return {p["id"]: (p["latitude"], p["longitude"]) for p in areas + monitors}


def fetch(url: str, first: int | None = None, last: int | None = None) -> bytes:
    headers = {} if first is None else {"Range": f"bytes={first}-{last}"}
    for attempt in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=headers), timeout=120) as response:
                return response.read()
        except OSError:
            if attempt == 3:
                raise
            time.sleep(2**attempt)


def pick_key(listing: str) -> str | None:
    """The bias-corrected one-hour ozone file. Some days were added later without a date in the name."""
    found = re.findall(r"<Key>([^<]*\.ave_1hr_o3_bc\.(?:\d{8}\.)?227\.grib2)</Key>", listing)
    return found[0] if found else None


def read_message(message: bytes, points: dict) -> tuple[datetime, datetime, dict[str, float]]:
    """Run time, start of the hour covered, and the value in ppb at each point."""
    handle = eccodes.codes_new_from_message(message)
    try:
        get = lambda key: eccodes.codes_get(handle, key)
        if get("units") != "ppb":
            raise ValueError(f"expected ppb, got {get('units')}")
        run = datetime.strptime(f"{get('dataDate')}{get('dataTime'):04d}", "%Y%m%d%H%M").replace(tzinfo=timezone.utc)
        first, last = (int(x) for x in get("stepRange").split("-"))
        if last - first != 1:
            raise ValueError(f"not a one-hour average: {first}-{last}")
        values = {}
        for name, (latitude, longitude) in points.items():
            value = eccodes.codes_grib_find_nearest(handle, latitude, longitude)[0].value
            # "No data" is left out, never stored as zero.
            if value != get("missingValue") and 0 <= value < 1000:
                values[name] = round(value, 1)
        return run, run + timedelta(hours=first), values
    finally:
        eccodes.codes_release(handle)


def messages(run: datetime, starts: list[datetime]):
    """Downloads only the blocks for these hours. Block n of a file is the hour n hours after the run."""
    listing = fetch(f"{BUCKET}/?list-type=2&prefix=AQMv7/CS/{run:%Y%m%d}/{run:%H}/").decode()
    key = pick_key(listing)
    if not key:
        raise FileNotFoundError("no file for this run")
    url = f"{BUCKET}/{key}"
    wanted = {int((start - run).total_seconds() // 3600) for start in starts}
    offset = 0
    for index in range(max(wanted) + 1):
        head = fetch(url, offset, offset + 15)
        if head[:4] != b"GRIB":
            raise ValueError("the file is not laid out as expected")
        length = struct.unpack(">Q", head[8:16])[0]
        if index in wanted:
            yield fetch(url, offset, offset + length - 1)
        offset += length


def read_hours(run: datetime, starts: list[datetime], points: dict) -> dict:
    found = {}
    for message in messages(run, starts):
        got_run, start, values = read_message(message, points)
        if got_run != run or start not in starts:
            raise ValueError(f"block is for {got_run} {start}, not what was asked")
        found[start] = values
    return found


def collect():
    points = places()
    days = [date(2026, 3, 1) + timedelta(days=i) for i in range((date(2026, 11, 30) - date(2026, 3, 1)).days + 1)]

    def one(day):
        run = run_for(day)
        try:
            return day, run, read_hours(run, wanted_hours(day), points), None
        except Exception as error:  # listed below, never filled from another run
            return day, run, {}, f"{type(error).__name__}: {error}"

    missing = []
    with ThreadPoolExecutor(8) as pool, open(HERE / "noaa-2026.csv", "w", newline="") as out:
        writer = csv.writer(out, lineterminator="\n")
        writer.writerow(["day", "run", "at", "place", "ppb"])
        for number, (day, run, hours, error) in enumerate(pool.map(one, days), 1):
            if error:
                missing.append(f"{day}: {error}")
            for start, values in sorted(hours.items()):
                for name in points:
                    writer.writerow([day, f"{run:%Y-%m-%dT%H:%MZ}", f"{start:%Y-%m-%dT%H:%MZ}", name, values.get(name, "")])
            if number % 25 == 0:
                print(f"{number} of {len(days)} days", flush=True)
    report = ["# NOAA archive, days with no data", "", f"{len(missing)} of {len(days)} days are missing.", ""]
    (HERE / "NOAA-MISSING.md").write_text("\n".join(report + [f"- {line}" for line in missing]) + "\n")
    print(f"finished; {len(missing)} days missing")


def compare(folder: str):
    """Every value the recorder saved, against the archive's value for the same run and hour."""
    areas = json.loads((ROOT / "config" / "areas.json").read_text())
    points = {a["id"]: (a["latitude"], a["longitude"]) for a in areas}
    saved: dict[datetime, dict[tuple[datetime, str], float]] = {}
    stamp = lambda ms: datetime.fromtimestamp(ms / 1000, timezone.utc)
    for path in Path(folder).rglob("noaaOzone.json"):
        data = json.loads(path.read_text())
        for sample in data["samples"]:
            if not (sample.get("value") or "").strip():
                continue
            attributes = sample["attributes"]
            # The service labels an hour by its end; the archive and the app use its start.
            key = (stamp(attributes["idp_validtime"]) - timedelta(hours=1), data["areaIds"][sample["locationId"]])
            saved.setdefault(stamp(attributes["idp_issueddate"]), {})[key] = float(sample["value"])
    lines = ["# Archive against the live service", "", "| Run (UTC) | Values compared | Largest difference, ppb | Average difference, ppb |", "| --- | --- | --- | --- |"]
    for run, values in sorted(saved.items()):
        # A few hours of each run are enough to show whether the two agree.
        starts = sorted({start for start, _ in values})[:6]
        try:
            archive = read_hours(run, starts, points)
        except Exception as error:
            lines.append(f"| {run:%Y-%m-%d %H:%M} | none | {type(error).__name__}: {error} | |")
            continue
        differences = [abs(values[start, area] - archive[start][area]) for start in starts for area in points if (start, area) in values and area in archive[start]]
        lines.append(f"| {run:%Y-%m-%d %H:%M} | {len(differences)} | {max(differences):.2f} | {sum(differences) / len(differences):.2f} |")
    lines += [
        "",
        "The live map service labels each hourly value with the end of the hour it averages, so its times are moved back one hour here.",
        "Small differences that remain come from the service redrawing NOAA's grid: it can take a neighbouring cell for the same point.",
    ]
    (HERE / "NOAA-COMPARE.md").write_text("\n".join(lines) + "\n")
    print("\n".join(lines))


if __name__ == "__main__":
    if sys.argv[1:2] == ["collect"]:
        collect()
    elif sys.argv[1:2] == ["compare"] and len(sys.argv) == 3:
        compare(sys.argv[2])
    else:
        sys.exit(__doc__)
