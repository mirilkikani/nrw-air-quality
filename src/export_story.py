"""Pick 640 real station-hours for the "How it works" story on the home page.

Each dot in the animation is one hour at one station: 80 hours per station, picked at random
(always the same ones) from the whole period. Hours without an NO2 value stay in, because the story
shows them falling out. Also writes the average NO2 of all calm and all windy hours.

Writes web/src/data/story.json:
  {"from", "to", "stations": [[lon, lat]], "dots": [[station, no2 or null, wind_kmh]], "calm", "windy"}

The story does not depend on today, so the daily job does not run this.

Run after dbt build:  python src/export_story.py
"""
import json
from pathlib import Path

import duckdb

ROOT = Path(__file__).resolve().parents[1]
DB = ROOT / "data" / "air.duckdb"
OUT = ROOT / "web" / "src" / "data" / "story.json"
PER_STATION = 80
CALM_BELOW = 5  # km/h
WINDY_FROM = 20  # km/h


def pick(rows, per_station=PER_STATION):
    """The same random hours every time, the same number for every station."""
    parts = [
        part.sample(per_station, random_state=42) for _, part in rows.groupby("station_code")
    ]
    codes = sorted(rows["station_code"].unique())
    dots = []
    for i in range(per_station):  # take turns, so the stations are mixed
        for part in parts:
            row = part.iloc[i]
            value = None if row["ugm3"] != row["ugm3"] else float(row["ugm3"])
            dots.append([codes.index(row["station_code"]), value, round(float(row["wind_kmh"]), 1)])
    return dots


def main():
    with duckdb.connect(str(DB), read_only=True) as con:
        rows = con.execute(
            """
            select w.station_code, w.hour_utc, w.wind_kmh, a.ugm3
            from stg_weather w
            left join stg_air a
              on a.station_code = w.station_code and a.hour_utc = w.hour_utc and a.pollutant = 'NO2'
            where w.hour_utc between (select min(hour_utc) from stg_air)
                                 and (select max(hour_utc) from stg_air)
            order by w.station_code, w.hour_utc
            """
        ).df()
        stations = con.execute(
            "select longitude, latitude from stg_stations order by station_code"
        ).fetchall()

    known = rows.dropna(subset=["ugm3"])
    calm = known.loc[known["wind_kmh"] < CALM_BELOW, "ugm3"]
    windy = known.loc[known["wind_kmh"] >= WINDY_FROM, "ugm3"]
    story = {
        "from": f"{rows['hour_utc'].min():%Y-%m-%d}",
        "to": f"{rows['hour_utc'].max():%Y-%m-%d}",
        "stations": [list(s) for s in stations],
        "dots": pick(rows),
        "calm": round(float(calm.mean()), 1),
        "windy": round(float(windy.mean()), 1),
    }
    OUT.write_text(json.dumps(story, separators=(",", ":")), encoding="utf-8")
    empty = sum(d[1] is None for d in story["dots"])
    print(f"{len(story['dots'])} dots, {empty} without a value")
    print(f"calm {story['calm']} ({len(calm)} hours), windy {story['windy']} ({len(windy)} hours)")


if __name__ == "__main__":
    main()
