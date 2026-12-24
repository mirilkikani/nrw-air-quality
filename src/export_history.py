"""Turn the dbt mart into one small JSON file for the History page of the website.

Writes web/src/data/history.json: one city-wide daily average (mean of all stations) of NO2
and PM10 per German day, plus a few numbers computed from the same data (seasons, weekdays,
New Year, worst days). German day = UTC + 1 h, like the UBA clock.

Run after dbt build:  python src/export_history.py
"""
import json
from pathlib import Path

import duckdb

ROOT = Path(__file__).resolve().parents[1]
DB = ROOT / "data" / "air.duckdb"
OUT = ROOT / "web" / "src" / "data" / "history.json"
MIN_VALUES = 150  # a full day has about 190 values (8 stations x 24 h); drop partial days


def r(x, digits=1):
    return None if x is None or x != x else round(float(x), digits)  # x != x: NaN


def main():
    con = duckdb.connect(str(DB), read_only=True)
    daily = con.sql(
        f"""
        select cast(hour_utc + interval 1 hour as date) as day,
               avg(no2_ugm3) as no2, avg(pm10_ugm3) as pm10, count(no2_ugm3) as n
        from mart_station_hour
        group by 1
        having count(no2_ugm3) >= {MIN_VALUES}
        order by 1
        """
    ).df()
    daily["day"] = daily["day"].astype(str)
    daily["month"] = daily["day"].str[5:7].astype(int)
    daily["year"] = daily["day"].str[:4].astype(int)
    daily["weekday"] = daily["day"].map(lambda d: __import__("datetime").date.fromisoformat(d).weekday())

    def mean(frame, col):
        return r(frame[col].mean())

    winter = daily[daily["month"].isin([12, 1, 2])]
    summer = daily[daily["month"].isin([6, 7, 8])]
    weekdays = daily[daily["weekday"] < 5]
    sundays = daily[daily["weekday"] == 6]

    # First hour of the year (00:00 to 01:00 German time): the fireworks hour
    midnight = con.sql(
        """
        select year(hour_utc + interval 1 hour) as year, avg(pm10_ugm3) as pm10
        from mart_station_hour
        where month(hour_utc + interval 1 hour) = 1 and day(hour_utc + interval 1 hour) = 1
          and hour(hour_utc + interval 1 hour) = 0
        group by 1 order by 1
        """
    ).df()
    new_year = [{"year": int(row["year"]), "pm10": r(row["pm10"], 0)} for _, row in midnight.iterrows()]

    def worst(col, n=5):
        top = daily.nlargest(n, col)
        return [{"day": row["day"], "value": r(row[col])} for _, row in top.iterrows()]

    result = {
        "from": daily["day"].iloc[0],
        "to": daily["day"].iloc[-1],
        "days": [[row["day"], r(row["no2"]), r(row["pm10"])] for _, row in daily.iterrows()],
        "mean": {"no2": mean(daily, "no2"), "pm10": mean(daily, "pm10")},
        "winter": {"no2": mean(winter, "no2"), "pm10": mean(winter, "pm10")},
        "summer": {"no2": mean(summer, "no2"), "pm10": mean(summer, "pm10")},
        "weekday": {"no2": mean(weekdays, "no2")},
        "sunday": {"no2": mean(sundays, "no2")},
        "newYear": new_year,
        "worst": {"no2": worst("no2"), "pm10": worst("pm10")},
    }
    OUT.write_text(json.dumps(result, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"Wrote {len(result['days'])} days ({result['from']} to {result['to']}) to {OUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
