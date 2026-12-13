"""Download hourly NO2 and PM10 for NRW stations from the UBA Air Data API.

Source: Umweltbundesamt mit Daten der Messnetze der Laender und des Bundes.
Raw answers are saved as JSON in data/raw/uba/, one file per station,
pollutant and month. Finished months are not downloaded again.

Run:  python src/download_uba.py
"""
import json
import time
from datetime import date, timedelta
from pathlib import Path

import requests

URL = "https://luftdaten.umweltbundesamt.de/api-proxy/measures/json"
OUT = Path(__file__).resolve().parents[1] / "data" / "raw" / "uba"
START = date(2024, 1, 1)

STATIONS = {
    "DENW043": "Essen-Ost Steeler Strasse",
    "DENW247": "Essen-Schuir",
    "DENW008": "Dortmund-Eving",
    "DENW136": "Dortmund Brackeler Strasse",
    "DENW059": "Koeln-Rodenkirchen",
    "DENW212": "Koeln Turiner Strasse",
    "DENW071": "Duesseldorf-Loerick",
    "DENW082": "Duesseldorf Corneliusstrasse",
}
POLLUTANTS = {"PM10": 1, "NO2": 5}
HOURLY = 2  # UBA scope id: one-hour average


def months(start, end):
    """Yield (first_day, last_day) for every month from start to end."""
    day = start
    while day <= end:
        next_month = (day.replace(day=1) + timedelta(days=32)).replace(day=1)
        yield day, min(next_month - timedelta(days=1), end)
        day = next_month


def count_values(answer):
    """Count hourly rows that have a value."""
    return sum(
        1
        for hours in answer.get("data", {}).values()
        for row in hours.values()
        if row[2] is not None
    )


def fetch(session, station, component, first, last):
    params = {
        "date_from": first.isoformat(),
        "date_to": last.isoformat(),
        "time_from": 1,
        "time_to": 24,
        "station": station,
        "component": component,
        "scope": HOURLY,
    }
    for attempt in range(3):
        try:
            response = session.get(URL, params=params, timeout=60)
            response.raise_for_status()
            return response.json()
        except (requests.RequestException, ValueError):
            if attempt == 2:
                raise
            time.sleep(5)


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    yesterday = date.today() - timedelta(days=1)
    totals = {}
    with requests.Session() as session:
        for station in STATIONS:
            for name, component in POLLUTANTS.items():
                total = 0
                for first, last in months(START, yesterday):
                    path = OUT / f"{station}_{name}_{first:%Y-%m}.json"
                    # the last two months can still change, so fetch them again
                    recent = (yesterday - last).days < 31
                    if path.exists() and not recent:
                        answer = json.loads(path.read_text(encoding="utf-8"))
                    else:
                        answer = fetch(session, station, component, first, last)
                        path.write_text(json.dumps(answer), encoding="utf-8")
                        time.sleep(0.5)  # be polite to a free service
                    total += count_values(answer)
                totals[station, name] = total
                print(f"{station} {name}: {total} hourly values")
    print(f"\nTotal: {sum(totals.values())} values, {START} to {yesterday}")
    empty = [f"{s} {p}" for (s, p), n in totals.items() if n == 0]
    if empty:
        print("No data for:", ", ".join(empty))


if __name__ == "__main__":
    main()
