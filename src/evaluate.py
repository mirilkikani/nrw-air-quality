"""Where is the model wrong? Error per station, per hour and on the worst days.

Uses the saved models and the same test hours as train_model.py.
Writes docs/results_evaluation.md.

Run after train_model.py:  python src/evaluate.py
"""
from pathlib import Path

import duckdb
import joblib
import pandas as pd

from baselines import TEST_START
from quality_report import markdown_table
from train_model import FEATURES, build_table

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"
REPORT = ROOT / "docs" / "results_evaluation.md"


def test_predictions(table):
    """Test hours with the forecast and the size of each miss."""
    parts = []
    for pollutant, part in table.groupby("pollutant"):
        test = part[part["hour_utc"] >= TEST_START].copy()
        model = joblib.load(DATA / f"model_{pollutant}.joblib")
        test["predicted"] = model.predict(test[FEATURES])
        test["error_model"] = (test["predicted"] - test["ugm3"]).abs()
        test["error_baseline"] = (test["lag_48h"] - test["ugm3"]).abs()
        parts.append(test)
    return pd.concat(parts, ignore_index=True)


def error_by(predictions, column):
    """Average error for every pollutant and every value of `column`."""
    result = (
        predictions.groupby(["pollutant", column])
        .agg(
            test_hours=("ugm3", "size"),
            average_ugm3=("ugm3", "mean"),
            mae_same_as_2_days_earlier=("error_baseline", "mean"),
            mae_model=("error_model", "mean"),
        )
        .reset_index()
        .sort_values(["pollutant", "mae_model"], ascending=[True, False])
    )
    return result.round(
        {"average_ugm3": 2, "mae_same_as_2_days_earlier": 2, "mae_model": 2}
    )


def error_per_hour(predictions):
    """One row per hour of the day, in German time (CET or CEST)."""
    local = predictions["hour_utc"].dt.tz_localize("UTC").dt.tz_convert("Europe/Berlin")
    result = predictions.assign(local_hour=local.dt.hour).pivot_table(
        index="local_hour",
        columns="pollutant",
        values=["error_baseline", "error_model"],
        aggfunc="mean",
    )
    names = {"error_baseline": "same_as_2_days_earlier", "error_model": "model"}
    result.columns = [f"{pollutant}_{names[kind]}" for kind, pollutant in result.columns]
    return result[sorted(result.columns)].round(2).reset_index()


def worst_days(predictions, count=5):
    """Days with the largest average miss, per pollutant, in German time."""
    local = predictions["hour_utc"].dt.tz_localize("UTC").dt.tz_convert("Europe/Berlin")
    days = (
        predictions.assign(day=local.dt.strftime("%d.%m.%Y"))
        .groupby(["pollutant", "day"])
        .agg(
            real_average=("ugm3", "mean"),
            forecast_average=("predicted", "mean"),
            mae_model=("error_model", "mean"),
        )
        .reset_index()
        .sort_values(["pollutant", "mae_model"], ascending=[True, False])
    )
    return days.groupby("pollutant").head(count).round(2)


def main():
    with duckdb.connect(str(DATA / "air.duckdb"), read_only=True) as con:
        table = build_table(con)
        stations = con.execute(
            "select station_code, station_name from stg_stations"
        ).df()

    predictions = test_predictions(table).merge(stations, on="station_code")

    report = [
        "# Where is the model wrong?",
        "",
        f"Test period: from {TEST_START:%d.%m.%Y}. MAE in µg/m³, lower is better.",
        "",
        "## Error per station (hardest first)",
        "",
        markdown_table(error_by(predictions, "station_name")),
        "",
        "## Error per hour of the day (German time)",
        "",
        markdown_table(error_per_hour(predictions)),
        "",
        "## Five worst days (all stations together)",
        "",
        markdown_table(worst_days(predictions)),
        "",
    ]
    REPORT.write_text("\n".join(report), encoding="utf-8")
    print("\n".join(report))


if __name__ == "__main__":
    main()
