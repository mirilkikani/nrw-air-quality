"""The model may only see values that are at least 48 hours old."""
import numpy as np
import pandas as pd

from baselines import add_lags, score
from forecast import forecast_rows
from train_model import add_weather_and_calendar, pollution_features

LAGS = ["lag_48h", "lag_168h", "mean_24h_before"]


def air(hours=400, station="A", start="2026-01-01"):
    """Fake measurements: the value is the row number, so every lag is easy to check."""
    return pd.DataFrame(
        {
            "station_code": station,
            "pollutant": "NO2",
            "hour_utc": pd.date_range(start, periods=hours, freq="h"),
            "ugm3": np.arange(hours, dtype=float),
        }
    )


def weather(hours, station="A"):
    return pd.DataFrame(
        {
            "station_code": station,
            "hour_utc": hours,
            "temperature_c": 5.0,
            "wind_kmh": 10.0,
            "wind_direction_deg": 90.0,
        }
    )


def test_lags_are_48_and_168_hours():
    row = pollution_features(air()).iloc[300]
    assert row["ugm3"] == 300
    assert row["lag_48h"] == 252
    assert row["lag_168h"] == 132
    # the 24 hours that end 48 hours earlier: 229 to 252
    assert row["mean_24h_before"] == np.mean(range(229, 253))


def test_nothing_newer_than_48_hours_leaks_in():
    """Change every value newer than 48 h. The features must stay the same."""
    data = air()
    changed = data.copy()
    changed.loc[253:, "ugm3"] = 9999.0
    before = pollution_features(data).loc[300, LAGS]
    after = pollution_features(changed).loc[300, LAGS]
    pd.testing.assert_series_equal(before, after)


def test_a_missing_row_does_not_shift_the_lags():
    rows = pollution_features(air().drop(index=[260, 261]))
    at = rows.set_index("hour_utc")
    start = pd.Timestamp("2026-01-01")
    assert at.loc[start + pd.Timedelta(hours=300), "lag_48h"] == 252
    assert np.isnan(at.loc[start + pd.Timedelta(hours=260 + 48), "lag_48h"])


def test_stations_do_not_mix():
    both = pd.concat([air(station="A"), air(station="B").assign(ugm3=1.0)])
    rows = pollution_features(both)
    assert set(rows.loc[rows["station_code"] == "B", "lag_48h"].dropna()) == {1.0}


def test_wind_from_the_east_has_only_an_east_part():
    data = pollution_features(air(3))
    row = add_weather_and_calendar(data, weather(data["hour_utc"]), ["A"]).iloc[0]
    assert round(row["wind_u"], 6) == 10
    assert round(row["wind_v"], 6) == 0


def test_forecast_for_tomorrow_has_every_hour_and_the_48_hour_value():
    data = air(24 * 14)  # known up to the end of "yesterday"
    today = data["hour_utc"].max() + pd.Timedelta(hours=1)
    tomorrow = pd.date_range(today + pd.Timedelta(days=1), periods=24, freq="h")
    rows = forecast_rows(data, weather(tomorrow), tomorrow)
    assert len(rows) == 24
    assert rows["ugm3"].isna().all()
    # the last 24 known values, in order
    assert rows["lag_48h"].tolist() == data["ugm3"].tail(24).tolist()


def test_baseline_lag_matches_by_time_not_by_row():
    rows = add_lags(air().drop(index=[100])).set_index("hour_utc")
    start = pd.Timestamp("2026-01-01")
    assert rows.loc[start + pd.Timedelta(hours=200), "same_as_2_days_earlier"] == 152
    assert np.isnan(rows.loc[start + pd.Timedelta(hours=148), "same_as_2_days_earlier"])


def test_baseline_score_on_a_steady_climb():
    # the value grows by 1 per hour, so the misses are exactly 48 and 168
    result = score(add_lags(air())).iloc[0]
    assert result["mae_same_as_2_days_earlier"] == 48
    assert result["mae_same_as_last_week"] == 168
    assert result["hours_scored"] == 400 - 168
