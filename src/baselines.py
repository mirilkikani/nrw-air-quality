"""Two simple forecasts that every model has to beat.

- same_as_2_days_earlier: the value 48 hours earlier (the last full day
  we know when we forecast tomorrow)
- same_as_last_week: the value 168 hours earlier

Scored on the test period with MAE (mean absolute error, in µg/m³).
Writes docs/results_baselines.md.

Run after `dbt build`:  python src/baselines.py
"""
from pathlib import Path

import duckdb
import pandas as pd

from quality_report import markdown_table

ROOT = Path(__file__).resolve().parents[1]
DB = ROOT / "data" / "air.duckdb"
REPORT = ROOT / "docs" / "results_baselines.md"
TEST_START = pd.Timestamp("2025-12-01")  # everything before is for training
LAGS = {"same_as_2_days_earlier": 48, "same_as_last_week": 168}


def add_lags(air):
    """Add the earlier value of the same station and pollutant to each row.

    Matching is by time, not by row position, so gaps cannot shift values.
    """
    keys = ["station_code", "pollutant", "hour_utc"]
    result = air[keys + ["ugm3"]]
    for name, hours in LAGS.items():
        earlier = air[keys + ["ugm3"]].copy()
        earlier["hour_utc"] = earlier["hour_utc"] + pd.Timedelta(hours=hours)
        result = result.merge(
            earlier.rename(columns={"ugm3": name}), on=keys, how="left"
        )
    return result


def score(rows):
    """MAE per pollutant, on hours where every forecast exists."""
    test = rows[rows["hour_utc"] >= TEST_START].dropna(subset=list(LAGS))
    out = []
    for pollutant, part in test.groupby("pollutant"):
        entry = {"pollutant": pollutant, "hours_scored": len(part)}
        for name in LAGS:
            entry[f"mae_{name}"] = round((part[name] - part["ugm3"]).abs().mean(), 2)
        out.append(entry)
    return pd.DataFrame(out)


def main():
    with duckdb.connect(str(DB), read_only=True) as con:
        air = con.execute("select * from stg_air").df()

    table = score(add_lags(air))
    report = [
        "# Baseline results",
        "",
        f"Test period: {TEST_START:%d.%m.%Y} to {air['hour_utc'].max():%d.%m.%Y}.",
        "MAE = average size of the error in µg/m³. Lower is better.",
        "",
        markdown_table(table),
        "",
    ]
    REPORT.write_text("\n".join(report), encoding="utf-8")
    print("\n".join(report))


if __name__ == "__main__":
    main()
