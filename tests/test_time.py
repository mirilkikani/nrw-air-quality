"""Time is the easiest thing to get wrong: CET source, UTC tables, German days on the site."""
import re
from datetime import date
from pathlib import Path

import duckdb
import pandas as pd
import pytest

from download_uba import months
from export_check import day_hours, values

STAGING = Path(__file__).resolve().parents[1] / "dbt" / "models" / "staging"


def run_model(name, con):
    """Run a dbt staging model on a small test table: {{ source('raw', 'x') }} becomes x."""
    sql = (STAGING / f"{name}.sql").read_text(encoding="utf-8")
    return con.execute(re.sub(r"\{\{\s*source\('raw', '(\w+)'\)\s*\}\}", r"\1", sql)).df()


def test_uba_time_is_cet_all_year():
    """UBA has no summer time, so 12:00 is 11:00 UTC in January and in July."""
    raw_air = pd.DataFrame(
        {
            "station_code": "A",
            "pollutant": "NO2",
            "date_start": ["2026-01-15 12:00:00", "2026-07-15 12:00:00", "2026-07-15 13:00:00"],
            "value": [1.0, 2.0, None],
        }
    )
    with duckdb.connect() as con:
        con.register("raw_air", raw_air)
        result = run_model("stg_air", con)
    assert sorted(result["hour_utc"]) == [
        pd.Timestamp("2026-01-15 11:00"),
        pd.Timestamp("2026-07-15 11:00"),
    ]  # the empty hour is dropped


@pytest.mark.parametrize(
    "day, count, first_utc",
    [
        ("2026-12-24", 24, "2026-12-23 23:00"),
        ("2026-07-15", 24, "2026-07-14 22:00"),
        ("2026-03-29", 23, "2026-03-28 23:00"),  # clocks go forward
        ("2026-10-25", 25, "2026-10-24 22:00"),  # clocks go back
    ],
)
def test_german_day_in_utc(day, count, first_utc):
    hours = day_hours(day)
    assert len(hours) == count
    assert hours[0] == pd.Timestamp(first_utc)


@pytest.mark.parametrize("day, missing", [("2026-03-29", [2]), ("2026-10-25", [])])
def test_the_site_always_gets_24_values(day, missing):
    hours = day_hours(day)
    result = values(pd.DataFrame({"hour_utc": hours, "ugm3": 7.0}), hours)
    assert len(result) == 24
    assert [h for h, v in enumerate(result) if v is None] == missing


def test_months_cover_every_day_once():
    result = list(months(date(2024, 1, 1), date(2024, 3, 10)))
    assert result == [
        (date(2024, 1, 1), date(2024, 1, 31)),
        (date(2024, 2, 1), date(2024, 2, 29)),
        (date(2024, 3, 1), date(2024, 3, 10)),
    ]
