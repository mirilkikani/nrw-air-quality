"""The forecast must cover exactly tomorrow in German time, also when the clocks change."""
from types import SimpleNamespace

import pandas as pd
import pytest

import forecast


def hours_seen_from(monkeypatch, now):
    """Run tomorrow_hours() as if it were `now` in Germany; return German clock times."""
    fake_now = lambda tz: pd.Timestamp(now, tz=tz)
    monkeypatch.setattr(
        forecast,
        "pd",
        SimpleNamespace(
            Timestamp=SimpleNamespace(now=fake_now),
            DateOffset=pd.DateOffset,
            date_range=pd.date_range,
        ),
    )
    return forecast.tomorrow_hours().tz_localize("UTC").tz_convert(forecast.ZONE)


@pytest.mark.parametrize(
    "now, day, count",
    [
        ("2026-06-10 15:00", "2026-06-11", 24),  # normal day
        ("2026-03-28 15:00", "2026-03-29", 23),  # tomorrow the clocks go forward
        ("2026-10-24 15:00", "2026-10-25", 25),  # tomorrow the clocks go back
        ("2026-03-29 15:00", "2026-03-30", 24),  # today the clocks went forward
        ("2026-10-25 15:00", "2026-10-26", 24),  # today the clocks went back
    ],
)
def test_forecast_covers_exactly_tomorrow(monkeypatch, now, day, count):
    local = hours_seen_from(monkeypatch, now)
    assert set(local.strftime("%Y-%m-%d")) == {day}
    assert local[0].hour == 0
    assert len(local) == count
