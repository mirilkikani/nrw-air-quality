"""Load the downloaded files into raw tables in DuckDB (data/air.duckdb).

Raw means: no cleaning. Times stay as text, exactly as the source sent them.
The tables are rebuilt on every run, so running twice gives the same result.

Run:  python src/load_raw.py
"""
import json
from pathlib import Path

import duckdb
import pandas as pd

DATA = Path(__file__).resolve().parents[1] / "data"
DB = DATA / "air.duckdb"


def air_rows(folder):
    """One row per station, pollutant and hour."""
    for path in sorted(folder.glob("*.json")):
        station, pollutant, _ = path.stem.split("_")
        answer = json.loads(path.read_text(encoding="utf-8"))
        data = answer.get("data") or {}
        for hours in data.values():
            for date_start, row in hours.items():
                yield {
                    "station_code": station,
                    "pollutant": pollutant,
                    "date_start": date_start,
                    "date_end": row[3],
                    "value": row[2],
                    "source_file": path.name,
                }


def weather_frames(folder):
    """One table per file: one row per station and hour."""
    for path in sorted(folder.glob("*.json")):
        answer = json.loads(path.read_text(encoding="utf-8"))
        frame = pd.DataFrame(answer["hourly"])
        frame.insert(0, "station_code", path.stem.split("_")[0])
        frame["source_file"] = path.name
        yield frame


def load(db_path=DB):
    air = pd.DataFrame(air_rows(DATA / "raw" / "uba"))
    weather = pd.concat(weather_frames(DATA / "raw" / "weather"), ignore_index=True)
    air["value"] = air["value"].astype("float64")

    with duckdb.connect(str(db_path)) as con:
        con.execute("create or replace table raw_air as select * from air")
        con.execute("create or replace table raw_weather as select * from weather")
        con.execute(
            "create or replace table raw_stations as select * from read_csv(?)",
            [str(DATA / "stations.csv")],
        )
        for table in ("raw_air", "raw_weather", "raw_stations"):
            rows = con.execute(f"select count(*) from {table}").fetchone()[0]
            print(f"{table}: {rows} rows")


if __name__ == "__main__":
    load()
