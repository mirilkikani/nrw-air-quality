"""Reading the downloaded files. Small files with the same shape as the real answers."""
import json

import pytest

from download_uba import STATIONS, count_values
from download_weather import station_rows
from load_raw import air_rows
from quality_report import longest_gap

ANSWER = {
    "data": {
        "1063": {
            "2024-01-01 00:00:00": [5, 2, 12, "2024-01-01 01:00:00", "0"],
            "2024-01-01 01:00:00": [5, 2, None, "2024-01-01 02:00:00", None],
        }
    }
}


def meta(codes):
    return {"stations": {str(i): [str(i), c, "name", "", "", "", "", "7.4", "51.5"] for i, c in enumerate(codes)}}


def test_air_rows_keep_empty_hours_and_the_file_name(tmp_path):
    (tmp_path / "DENW008_NO2_2024-01.json").write_text(json.dumps(ANSWER), encoding="utf-8")
    rows = list(air_rows(tmp_path))
    assert [r["value"] for r in rows] == [12, None]
    assert rows[0]["station_code"] == "DENW008"
    assert rows[0]["pollutant"] == "NO2"
    assert rows[0]["date_start"] == "2024-01-01 00:00:00"


def test_a_month_without_data_gives_no_rows(tmp_path):
    (tmp_path / "DENW247_PM10_2024-01.json").write_text('{"data": []}', encoding="utf-8")
    assert list(air_rows(tmp_path)) == []


def test_count_values_skips_empty_hours():
    assert count_values(ANSWER) == 1


def test_only_our_stations_are_kept():
    rows = station_rows(meta([*STATIONS, "DEBY001"]))
    assert {r["code"] for r in rows} == set(STATIONS)


def test_a_missing_station_stops_the_download():
    with pytest.raises(SystemExit, match="DENW008"):
        station_rows(meta([c for c in STATIONS if c != "DENW008"]))


def test_longest_gap():
    assert longest_gap({0, 1, 5, 6}, range(8)) == 3
