"""Backtest for the Check page: the model's forecast next to what was measured, for the last days.

For each recent day D the forecast is made exactly like forecast.py makes tomorrow's: only measured
values from before D are used (the model needs 48 h old values anyway), plus that day's weather.
Weather is the recorded weather, not a weather forecast, so the check is a little kinder than
real life. Every day shown is after the training period (test period starts 2025-12-01).

Writes web/src/data/check.json:
  {"days": [{"day": "2026-12-16", "stations": [{"code", "name", "no2": {"forecast": [24], "measured": [24]}, "pm10": {...}}]}]}
Missing values stay null (Essen-Schuir has no PM10).

Run after dbt build and train_model:  python src/export_check.py
"""
import json
import sys
from pathlib import Path

import duckdb
import joblib
import pandas as pd

from forecast import ZONE, forecast_rows
from train_model import FEATURES

sys.stdout.reconfigure(encoding="utf-8")

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"
OUT = ROOT / "web" / "src" / "data" / "check.json"
DAYS = 7
MIN_VALUES = 150  # a full day has about 190 NO2 values (8 stations x 24 h); skip partial days


def day_hours(day):
    """The 24 hours of a German day, as UTC without time zone (same rule as forecast.py)."""
    start = pd.Timestamp(day, tz=ZONE)
    hours = pd.date_range(start, start + pd.DateOffset(days=1), freq="h", inclusive="left")
    return hours.tz_convert("UTC").tz_localize(None)


def values(frame, hours):
    """One value per German clock hour 0 to 23, None where missing (also on clock-change days)."""
    s = frame.set_index("hour_utc")["ugm3"].reindex(hours)
    clock = hours.tz_localize("UTC").tz_convert(ZONE).hour
    s = s.groupby(clock).first().reindex(range(24))
    return [None if pd.isna(v) else round(float(v), 1) for v in s]


def main():
    with duckdb.connect(str(DATA / "air.duckdb"), read_only=True) as con:
        air = con.execute("select station_code, pollutant, hour_utc, ugm3 from stg_air").df()
        weather = con.execute("select * from stg_weather").df()
        stations = con.execute("select station_code, station_name from stg_stations").df()

    local_day = (air["hour_utc"].dt.tz_localize("UTC").dt.tz_convert(ZONE)).dt.strftime("%Y-%m-%d")
    counts = air[air["pollutant"] == "NO2"].groupby(local_day)["ugm3"].count()
    days = sorted(counts[counts >= MIN_VALUES].index)[-DAYS:]
    print("Days:", days)

    models = {p: joblib.load(DATA / f"model_{p}.joblib") for p in ["NO2", "PM10"]}
    names = dict(zip(stations["station_code"], stations["station_name"]))
    out_days = []
    for day in days:
        hours = day_hours(day)
        before = air[air["hour_utc"] < hours[0]]  # nothing from the day itself
        rows = forecast_rows(before, weather, hours)
        if rows["temperature_c"].isna().any():
            print(f"  {day}: no weather, skipped")
            continue
        preds = []
        for pollutant, part in rows.groupby("pollutant"):
            preds.append(part.assign(ugm3=models[pollutant].predict(part[FEATURES])))
        preds = pd.concat(preds)

        entries = []
        for code in sorted(names):
            entry = {"code": code, "name": names[code]}
            for p in ["NO2", "PM10"]:
                f = preds[(preds["station_code"] == code) & (preds["pollutant"] == p)]
                m = air[(air["station_code"] == code) & (air["pollutant"] == p)]
                entry[p.lower()] = {"forecast": values(f, hours), "measured": values(m, hours)}
            entries.append(entry)
        out_days.append({"day": day, "stations": entries})

    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps({"days": out_days}, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

    # A check on the numbers: mean absolute error per day, all stations together
    for d in out_days:
        errs = {"no2": [], "pm10": []}
        for s in d["stations"]:
            for p in errs:
                for f, m in zip(s[p]["forecast"], s[p]["measured"]):
                    if f is not None and m is not None:
                        errs[p].append(abs(f - m))
        print(d["day"], {p: round(sum(v) / len(v), 2) if v else None for p, v in errs.items()}, {p: len(v) for p, v in errs.items()})
    print(f"Wrote {len(out_days)} days to {OUT.relative_to(ROOT)} ({OUT.stat().st_size // 1024} KB)")


if __name__ == "__main__":
    main()
