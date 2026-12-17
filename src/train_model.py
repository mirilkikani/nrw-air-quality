"""Train one model per pollutant that forecasts each hour of tomorrow.

Rule: the forecast for all of tomorrow is made today, when pollution is
known up to yesterday. So the newest value we may use is 48 hours old.
Inputs (features):
- pollution: value 48 h earlier, value 168 h earlier, average of the
  24 hours that end 48 h earlier
- weather at the target hour (Open-Meteo archived forecast)
- calendar: hour, weekday, month; station

Model: HistGradientBoostingRegressor (scikit-learn), a boosted tree model
like LightGBM, small enough for a laptop.
Train: before 01.12.2025. Test: from 01.12.2025 (same as the baselines).
Writes docs/results_model.md and data/model_<pollutant>.joblib.

Run after `dbt build`:  python src/train_model.py
"""
from pathlib import Path

import duckdb
import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import HistGradientBoostingRegressor

from baselines import TEST_START
from quality_report import markdown_table

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"
REPORT = ROOT / "docs" / "results_model.md"
WEATHER = [
    "temperature_c",
    "humidity_pct",
    "rain_mm",
    "wind_kmh",
    "pressure_hpa",
    "cloud_pct",
    "wind_u",
    "wind_v",
]
FEATURES = (
    ["lag_48h", "lag_168h", "mean_24h_before"]
    + WEATHER
    + ["hour", "weekday", "month", "station_id"]
)


def pollution_features(air):
    """Add lag features per station and pollutant on a full hourly grid."""
    parts = []
    for (station, pollutant), group in air.groupby(["station_code", "pollutant"]):
        series = group.set_index("hour_utc")["ugm3"]
        hours = pd.date_range(series.index.min(), series.index.max(), freq="h")
        series = series.reindex(hours)
        frame = pd.DataFrame({"ugm3": series})
        frame["lag_48h"] = series.shift(48)
        frame["lag_168h"] = series.shift(168)
        frame["mean_24h_before"] = (
            series.rolling(24, min_periods=12).mean().shift(48)
        )
        frame["station_code"] = station
        frame["pollutant"] = pollutant
        parts.append(frame.rename_axis("hour_utc").reset_index())
    return pd.concat(parts, ignore_index=True)


def add_weather_and_calendar(rows, weather, stations):
    rows = rows.merge(weather, on=["station_code", "hour_utc"], how="left")
    radians = np.deg2rad(rows["wind_direction_deg"])
    rows["wind_u"] = rows["wind_kmh"] * np.sin(radians)
    rows["wind_v"] = rows["wind_kmh"] * np.cos(radians)
    rows["hour"] = rows["hour_utc"].dt.hour
    rows["weekday"] = rows["hour_utc"].dt.day_of_week
    rows["month"] = rows["hour_utc"].dt.month
    ids = {code: i for i, code in enumerate(sorted(stations))}
    rows["station_id"] = rows["station_code"].map(ids)
    return rows


def build_table(con):
    air = con.execute("select station_code, pollutant, hour_utc, ugm3 from stg_air").df()
    weather = con.execute("select * from stg_weather").df()
    rows = pollution_features(air)
    rows = add_weather_and_calendar(rows, weather, air["station_code"].unique())
    # keep hours with a real value and the same inputs the baselines need
    return rows.dropna(subset=["ugm3", "lag_48h", "lag_168h"])


def mae(a, b):
    return round(float(np.mean(np.abs(a - b))), 2)


def main():
    with duckdb.connect(str(DATA / "air.duckdb"), read_only=True) as con:
        table = build_table(con)

    results = []
    for pollutant, part in table.groupby("pollutant"):
        train = part[part["hour_utc"] < TEST_START]
        test = part[part["hour_utc"] >= TEST_START]
        model = HistGradientBoostingRegressor(
            max_iter=300,
            learning_rate=0.05,
            categorical_features=[FEATURES.index("station_id")],
            random_state=42,
        )
        model.fit(train[FEATURES], train["ugm3"])
        joblib.dump(model, DATA / f"model_{pollutant}.joblib")

        predicted = model.predict(test[FEATURES])
        baseline = mae(test["lag_48h"], test["ugm3"])
        result = mae(predicted, test["ugm3"])
        results.append(
            {
                "pollutant": pollutant,
                "train_hours": len(train),
                "test_hours": len(test),
                "mae_same_as_2_days_earlier": baseline,
                "mae_model": result,
                "improvement_pct": round(100 * (baseline - result) / baseline, 1),
            }
        )

    table_md = markdown_table(pd.DataFrame(results))
    report = [
        "# Model results",
        "",
        f"Test period: from {TEST_START:%d.%m.%Y}. MAE in µg/m³, lower is better.",
        "Same test hours for model and baseline.",
        "",
        table_md,
        "",
        "Note: the weather inputs are archived forecasts, which are probably",
        "closer to reality than a true forecast made the day before.",
        "",
    ]
    REPORT.write_text("\n".join(report), encoding="utf-8")
    print("\n".join(report))


if __name__ == "__main__":
    main()

