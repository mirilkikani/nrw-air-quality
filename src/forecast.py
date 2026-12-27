"""Forecast every hour of tomorrow and save it for the app.

Uses the saved models and the newest data in data/air.duckdb.
Writes app/forecast_tomorrow.csv (small, so it can go to GitHub).

Run after download_uba, download_weather, load_raw and `dbt build`:
    python src/forecast.py
"""
from pathlib import Path

import duckdb
import joblib
import pandas as pd

from train_model import FEATURES, add_weather_and_calendar, pollution_features

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"
OUT = ROOT / "app" / "forecast_tomorrow.csv"
ZONE = "Europe/Berlin"


def tomorrow_hours():
    """All hours of tomorrow in German time, as UTC without time zone."""
    # DateOffset counts calendar days; 24 fixed hours would be wrong when the clocks change
    start = pd.Timestamp.now(tz=ZONE).normalize() + pd.DateOffset(days=1)
    end = start + pd.DateOffset(days=1)
    hours = pd.date_range(start, end, freq="h", inclusive="left")
    return hours.tz_convert("UTC").tz_localize(None)


def forecast_rows(air, weather, hours):
    """One row with all features for every station, pollutant and hour."""
    pairs = air[["station_code", "pollutant"]].drop_duplicates()
    # empty rows for tomorrow, so the lags can be counted into the future
    future = pairs.merge(pd.DataFrame({"hour_utc": hours}), how="cross")
    rows = pollution_features(pd.concat([air, future], ignore_index=True))
    rows = rows[rows["hour_utc"].isin(hours)]
    return add_weather_and_calendar(rows, weather, air["station_code"].unique())


def main():
    with duckdb.connect(str(DATA / "air.duckdb"), read_only=True) as con:
        air = con.execute(
            "select station_code, pollutant, hour_utc, ugm3 from stg_air"
        ).df()
        weather = con.execute("select * from stg_weather").df()
        stations = con.execute(
            "select station_code, station_name, latitude, longitude from stg_stations"
        ).df()

    rows = forecast_rows(air, weather, tomorrow_hours())
    if rows["temperature_c"].isna().any():
        raise SystemExit("No weather for tomorrow. Run download_weather.py first.")

    parts = []
    for pollutant, part in rows.groupby("pollutant"):
        model = joblib.load(DATA / f"model_{pollutant}.joblib")
        parts.append(part.assign(forecast_ugm3=model.predict(part[FEATURES]).round(1)))
    result = pd.concat(parts).merge(stations, on="station_code")

    local = result["hour_utc"].dt.tz_localize("UTC").dt.tz_convert(ZONE)
    result["time_german"] = local.dt.strftime("%Y-%m-%d %H:%M")
    # False means the value from 48 h earlier is missing: trust the row less
    result["has_recent_data"] = result["lag_48h"].notna()

    columns = [
        "station_code",
        "station_name",
        "latitude",
        "longitude",
        "pollutant",
        "time_german",
        "forecast_ugm3",
        "has_recent_data",
    ]
    OUT.parent.mkdir(exist_ok=True)
    result[columns].sort_values(columns[:1] + ["pollutant", "time_german"]).to_csv(
        OUT, index=False
    )

    print(f"Newest measured hour (UTC): {air['hour_utc'].max()}")
    print(f"Saved {len(result)} rows to {OUT.relative_to(ROOT)}")
    print(f"Rows with the 48 h value: {result['has_recent_data'].mean():.0%}")


if __name__ == "__main__":
    main()
