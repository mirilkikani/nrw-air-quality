"""Download tomorrow's NO2 and PM10 for big cities in 7 countries for the website.

Source: Open-Meteo Air Quality API, which serves CAMS model data (Copernicus
Atmosphere Monitoring Service). These are MODEL values, not measurements.
Free for non-commercial use. Credit both CAMS and Open-Meteo on the site.
Germany is not here: its values come from our own model (export_web.py).

Writes web/src/data/countries.json: per city 24 hourly values (local time)
for the same day as forecast.json.

Run after export_web.py:  python src/export_countries.py
"""
import json
import sys
import time
from pathlib import Path

import requests

ROOT = Path(__file__).resolve().parents[1]
FORECAST = ROOT / "web" / "src" / "data" / "forecast.json"
OUT = ROOT / "web" / "src" / "data" / "countries.json"
URL = "https://air-quality-api.open-meteo.com/v1/air-quality"

CITIES = [
    ("IN", "Delhi", 28.61, 77.21),
    ("IN", "Mumbai", 19.08, 72.88),
    ("IN", "Kolkata", 22.57, 88.36),
    ("IN", "Bengaluru", 12.97, 77.59),
    ("NL", "Amsterdam", 52.37, 4.90),
    ("NL", "Rotterdam", 51.92, 4.48),
    ("NL", "Utrecht", 52.09, 5.12),
    ("FR", "Paris", 48.86, 2.35),
    ("FR", "Lyon", 45.76, 4.84),
    ("FR", "Marseille", 43.30, 5.37),
    ("PL", "Warsaw", 52.23, 21.01),
    ("PL", "Kraków", 50.06, 19.94),
    ("PL", "Wrocław", 51.11, 17.04),
    ("IT", "Milan", 45.46, 9.19),
    ("IT", "Rome", 41.90, 12.50),
    ("IT", "Naples", 40.85, 14.27),
    ("GB", "London", 51.51, -0.13),
    ("GB", "Manchester", 53.48, -2.24),
    ("GB", "Birmingham", 52.49, -1.89),
    ("US", "New York", 40.71, -74.01),
    ("US", "Los Angeles", 34.05, -118.24),
    ("US", "Chicago", 41.88, -87.63),
    ("US", "Houston", 29.76, -95.37),
]


def fetch(session, lat, lon):
    params = {
        "latitude": lat,
        "longitude": lon,
        "hourly": "nitrogen_dioxide,pm10",
        "forecast_days": 3,
        "timezone": "auto",
    }
    for attempt in range(3):
        try:
            response = session.get(URL, params=params, timeout=60)
            response.raise_for_status()
            return response.json()
        except requests.RequestException as error:
            print(f"  retry {attempt + 1}: {error}")
            time.sleep(5)
    raise RuntimeError("Open-Meteo air quality API did not answer")


def main():
    sys.stdout.reconfigure(encoding="utf-8")  # city names with ł on a Windows console
    day = json.loads(FORECAST.read_text(encoding="utf-8"))["day"]
    session = requests.Session()
    cities = []
    for country, name, lat, lon in CITIES:
        hourly = fetch(session, lat, lon)["hourly"]
        rows = [i for i, t in enumerate(hourly["time"]) if t.startswith(day)]
        if len(rows) < 23:  # 23 is a full day when the clocks go forward
            print(f"  skip {name}: {len(rows)} hours for {day}")
            continue

        def pick(key):
            by_hour = {}
            for i in rows:  # one value per clock hour, also on clock-change days
                by_hour.setdefault(int(hourly["time"][i][11:13]), hourly[key][i])
            values = [by_hour.get(h) for h in range(24)]
            return [None if v is None else round(v, 1) for v in values]

        cities.append(
            {"country": country, "name": name, "lat": lat, "lon": lon,
             "no2": pick("nitrogen_dioxide"), "pm10": pick("pm10")}
        )
        print(f"{country} {name}: ok")
        time.sleep(0.3)

    OUT.write_text(json.dumps({"day": day, "cities": cities}, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"Wrote {len(cities)} cities for {day} to {OUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
