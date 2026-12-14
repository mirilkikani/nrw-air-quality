"""Write a data quality report to docs/data_quality.md.

Run after `dbt build`:  python src/quality_report.py
"""
from pathlib import Path

import duckdb
import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
DB = ROOT / "data" / "air.duckdb"
REPORT = ROOT / "docs" / "data_quality.md"
POLLUTANTS = ["NO2", "PM10"]


def longest_gap(present, hours):
    """Longest run of hours without a value."""
    longest = run = 0
    for hour in hours:
        run = 0 if hour in present else run + 1
        longest = max(longest, run)
    return longest


def completeness(air, stations):
    """One row per station and pollutant: how much data is there?"""
    hours = pd.date_range(air["hour_utc"].min(), air["hour_utc"].max(), freq="h")
    rows = []
    for code, name in stations.itertuples(index=False):
        for pollutant in POLLUTANTS:
            part = air[(air["station_code"] == code) & (air["pollutant"] == pollutant)]
            rows.append(
                {
                    "station": name,
                    "pollutant": pollutant,
                    "hours": len(part),
                    "complete_pct": round(100 * len(part) / len(hours), 1),
                    "longest_gap_h": longest_gap(set(part["hour_utc"]), hours),
                    "average": round(part["ugm3"].mean(), 1) if len(part) else None,
                    "maximum": part["ugm3"].max() if len(part) else None,
                }
            )
    return pd.DataFrame(rows), hours


def markdown_table(frame):
    lines = [
        "| " + " | ".join(frame.columns) + " |",
        "|" + "---|" * len(frame.columns),
    ]
    for row in frame.astype(object).itertuples(index=False):
        cells = ["-" if pd.isna(v) else str(v) for v in row]
        lines.append("| " + " | ".join(cells) + " |")
    return "\n".join(lines)


def main():
    with duckdb.connect(str(DB), read_only=True) as con:
        air = con.execute("select * from stg_air").df()
        stations = con.execute(
            "select station_code, station_name from stg_stations order by 1"
        ).df()

    table, hours = completeness(air, stations)
    top = (
        air.merge(stations, on="station_code")
        .sort_values("ugm3", ascending=False)
        .head(5)[["station_name", "pollutant", "hour_utc", "ugm3"]]
    )
    new_year = (top["hour_utc"].dt.strftime("%m-%d").isin(["12-31", "01-01"])).sum()

    report = [
        "# Data quality report",
        "",
        f"Period (UTC): {hours[0]} to {hours[-1]} ({len(hours)} hours).",
        "Values in µg/m³. Created by `src/quality_report.py`.",
        "",
        "## Completeness per station",
        "",
        markdown_table(table),
        "",
        "## Five highest hours",
        "",
        markdown_table(top),
        "",
        f"Of these, {new_year} fall on 31 December or 1 January.",
        "",
    ]
    REPORT.write_text("\n".join(report), encoding="utf-8")
    print("\n".join(report))


if __name__ == "__main__":
    main()
