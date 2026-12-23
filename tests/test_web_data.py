"""The gate that decides if new data may go on the website."""
from datetime import date

import pytest

from check_web_data import problems
from download_uba import STATIONS

TODAY = date(2026, 12, 23)


def good():
    day = [10.0] * 24
    return {
        "forecast": {
            "day": "2026-12-24",
            "stations": [
                {"code": c, "no2": day, "pm10": [None] * 24 if c == "DENW247" else day}
                for c in STATIONS
            ],
        },
        "countries": {
            "day": "2026-12-24",
            "cities": [{"country": f"C{i % 7}"} for i in range(23)],
        },
        "history": {"to": "2026-12-22"},
        "check": {"days": [{}] * 7},
    }


def check(data):
    return problems(data["forecast"], data["countries"], data["history"], data["check"], TODAY)


def test_good_data_passes():
    assert check(good()) == []


def break_day(d): d["forecast"]["day"] = "2026-12-18"
def break_station(d): d["forecast"]["stations"].pop()
def break_hours(d): d["forecast"]["stations"][0]["no2"] = [None] * 5 + [10.0] * 19
def break_unit(d): d["forecast"]["stations"][0]["no2"] = [10000.0] * 24
def break_cities(d): d["countries"]["cities"].pop()
def break_history(d): d["history"]["to"] = "2026-12-01"
def break_check(d): d["check"]["days"].pop()


@pytest.mark.parametrize(
    "damage, message",
    [
        (break_day, "forecast is for 2026-12-18, expected 2026-12-24"),
        (break_station, "7 stations"),
        (break_hours, "only 19 hours"),
        (break_unit, "out of range"),
        (break_cities, "22 of 23 cities"),
        (break_history, "older than a week"),
        (break_check, "6 days, expected 7"),
    ],
)
def test_bad_data_is_stopped(damage, message):
    data = good()
    damage(data)
    assert any(message in line for line in check(data))


def test_the_clock_change_day_may_miss_one_hour():
    data = good()
    data["forecast"]["stations"][0]["no2"] = [10.0] * 2 + [None] + [10.0] * 21
    assert check(data) == []
