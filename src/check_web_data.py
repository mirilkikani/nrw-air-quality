"""Safety gate before the website is updated: stop if the new JSON files look wrong.

The daily job runs this last. If it fails, nothing is published and the site keeps
yesterday's data.

Run after all export scripts:  python src/check_web_data.py
"""
import json
import sys
from datetime import timedelta
from pathlib import Path

import pandas as pd

WEB = Path(__file__).resolve().parents[1] / "web" / "src" / "data"
MAX_UGM3 = 2000  # far above any real hour; catches broken units


def problems(forecast, countries, history, check, today):
    """Return a list of sentences, empty when everything is fine."""
    found = []
    tomorrow = (today + timedelta(days=1)).isoformat()
    if forecast["day"] != tomorrow:
        found.append(f"forecast is for {forecast['day']}, expected {tomorrow}")
    if len(forecast["stations"]) != 8:
        found.append(f"{len(forecast['stations'])} stations, expected 8")
    for s in forecast["stations"]:
        for pollutant in ("no2", "pm10"):
            if s["code"] == "DENW247" and pollutant == "pm10":
                continue  # Essen-Schuir has no PM10
            values = [v for v in s[pollutant] if v is not None]
            if len(s[pollutant]) != 24 or len(values) < 23:
                found.append(f"{s['code']} {pollutant}: only {len(values)} hours")
            elif not all(-5 <= v <= MAX_UGM3 for v in values):
                found.append(f"{s['code']} {pollutant}: value out of range")
    if countries["day"] != forecast["day"]:
        found.append(f"countries are for {countries['day']}, forecast for {forecast['day']}")
    if len({c["country"] for c in countries["cities"]}) != 7 or len(countries["cities"]) != 23:
        found.append(f"only {len(countries['cities'])} of 23 cities")
    oldest_ok = (today - timedelta(days=7)).isoformat()
    if history["to"] < oldest_ok:
        found.append(f"newest measured day is {history['to']}, older than a week")
    if len(check["days"]) != 7:
        found.append(f"check page has {len(check['days'])} days, expected 7")
    return found


def main():
    def read(name):
        def no_nan(value):
            raise ValueError(f"{name}.json contains {value}")

        return json.loads((WEB / f"{name}.json").read_text(encoding="utf-8"), parse_constant=no_nan)

    today = pd.Timestamp.now(tz="Europe/Berlin").date()
    found = problems(read("forecast"), read("countries"), read("history"), read("check"), today)
    for line in found:
        print("PROBLEM:", line)
    if found:
        sys.exit(1)
    print(f"All website data is fine. Forecast day: {today + timedelta(days=1)}")


if __name__ == "__main__":
    main()
