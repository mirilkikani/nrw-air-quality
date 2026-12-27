"""Turn app/forecast_tomorrow.csv into small JSON for the website.

Writes web/src/data/forecast.json: one entry per station with 24 hourly values
(German time) for NO2 and PM10. Missing values stay null (Essen-Schuir has no PM10).

Run after forecast.py:  python src/export_web.py
"""
import json
from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "app" / "forecast_tomorrow.csv"
OUT = ROOT / "web" / "src" / "data" / "forecast.json"


def main():
    data = pd.read_csv(SOURCE)
    data["hour"] = data["time_german"].str[11:13].astype(int)
    stations = []
    for (code, name, lat, lon), part in data.groupby(
        ["station_code", "station_name", "latitude", "longitude"]
    ):
        entry = {"code": code, "name": name, "lat": lat, "lon": lon}
        for pollutant in ["NO2", "PM10"]:
            # clock-change days have 23 or 25 hours: first value per clock hour
            values = part[part["pollutant"] == pollutant].groupby("hour")["forecast_ugm3"].first()
            entry[pollutant.lower()] = [
                None if pd.isna(values.get(h)) else float(values[h]) for h in range(24)
            ]
        stations.append(entry)

    # Rain for the whole day in mm, averaged over the stations. The site uses it for its page change.
    hourly = data.drop_duplicates(["station_code", "time_german"])
    rain = float(round(hourly.groupby("station_code")["rain_mm"].sum().mean(), 1))
    result = {"day": data["time_german"].iloc[0][:10], "rain_mm": rain, "stations": stations}
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(result, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"Wrote {len(stations)} stations for {result['day']} to {OUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
