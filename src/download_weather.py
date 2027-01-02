"""Download hourly weather for each air quality station from Open-Meteo.

Weather data by Open-Meteo.com (CC BY 4.0). Free for non-commercial use.
These are weather model values at the station's location, not measurements.

Station coordinates come from the UBA Air Data API and are saved to
data/stations.csv. Weather is saved as JSON in data/raw/weather/, one file
per station and month, in GMT. The last day is tomorrow (a forecast).

Run:  python src/download_weather.py
"""
import csv
import json
import time
from datetime import date, timedelta

import requests

from download_uba import OUT, START, STATIONS, months

META_URL = "https://luftdaten.umweltbundesamt.de/api-proxy/meta/json"
WEATHER_URL = "https://historical-forecast-api.open-meteo.com/v1/forecast"
DATA = OUT.parents[1]
WEATHER_OUT = DATA / "raw" / "weather"
VARIABLES = [
    "temperature_2m",
    "relative_humidity_2m",
    "precipitation",
    "wind_speed_10m",
    "wind_direction_10m",
    "pressure_msl",
    "cloud_cover",
]


def get_json(session, url, params):
    for attempt in range(3):
        try:
            response = session.get(url, params=params, timeout=60)
            response.raise_for_status()
            return response.json()
        except (requests.RequestException, ValueError):
            if attempt == 2:
                raise
            time.sleep(5)


def station_rows(meta):
    """Pick our stations out of the UBA meta answer."""
    rows = [
        {"code": s[1], "name": s[2], "longitude": float(s[7]), "latitude": float(s[8])}
        for s in meta["stations"].values()
        if s[1] in STATIONS
    ]
    missing = set(STATIONS) - {r["code"] for r in rows}
    if missing:
        raise SystemExit(f"Stations not found in UBA meta data: {sorted(missing)}")
    return sorted(rows, key=lambda r: r["code"])


def station_meta(session):
    """Ask UBA for the station list. Some days have none (31.12.2026), so try earlier days too."""
    for days_back in range(2, 9):
        day = (date.today() - timedelta(days=days_back)).isoformat()
        params = {
            "use": "airquality",
            "date_from": day,
            "date_to": day,
            "time_from": 1,
            "time_to": 2,
            "lang": "en",
        }
        meta = get_json(session, META_URL, params)
        if meta.get("stations"):
            return meta
        print(f"No station list for {day}, trying the day before.")
    raise SystemExit("UBA gave no station list for the last days.")


def save_stations(session):
    rows = station_rows(station_meta(session))
    DATA.mkdir(parents=True, exist_ok=True)
    with open(DATA / "stations.csv", "w", newline="", encoding="utf-8") as file:
        writer = csv.DictWriter(file, fieldnames=list(rows[0]))
        writer.writeheader()
        writer.writerows(rows)
    return rows


def count_hours(answer):
    """Count hours that have a temperature value."""
    return sum(v is not None for v in answer["hourly"]["temperature_2m"])


def main():
    WEATHER_OUT.mkdir(parents=True, exist_ok=True)
    end = date.today() + timedelta(days=1)
    total = 0
    with requests.Session() as session:
        for station in save_stations(session):
            station_total = 0
            for first, last in months(START, end):
                path = WEATHER_OUT / f"{station['code']}_{first:%Y-%m}.json"
                # recent months can still change, so fetch them again
                recent = (end - last).days < 31
                if path.exists() and not recent:
                    answer = json.loads(path.read_text(encoding="utf-8"))
                else:
                    params = {
                        "latitude": station["latitude"],
                        "longitude": station["longitude"],
                        "start_date": first.isoformat(),
                        "end_date": last.isoformat(),
                        "hourly": ",".join(VARIABLES),
                        "timezone": "GMT",
                    }
                    answer = get_json(session, WEATHER_URL, params)
                    path.write_text(json.dumps(answer), encoding="utf-8")
                    time.sleep(0.5)  # be polite to a free service
                station_total += count_hours(answer)
            total += station_total
            print(f"{station['code']} {station['name']}: {station_total} hours")
    print(f"\nTotal: {total} hours, {START} to {end}")


if __name__ == "__main__":
    main()
