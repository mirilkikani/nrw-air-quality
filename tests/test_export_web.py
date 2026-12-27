"""The website file must have 24 values per station, with gaps kept as gaps."""
import json

import pandas as pd

import export_web


def test_website_file_has_24_hours_and_keeps_gaps(tmp_path, monkeypatch):
    rows = [
        {
            "station_code": "A",
            "station_name": "Test station",
            "latitude": 51.5,
            "longitude": 7.0,
            "pollutant": "NO2",
            "time_german": f"2026-06-11 {hour:02d}:00",
            "forecast_ugm3": float(hour),
        }
        for hour in range(24)
        if hour != 5  # one missing hour
    ]
    source, out = tmp_path / "forecast.csv", tmp_path / "forecast.json"
    pd.DataFrame(rows).to_csv(source, index=False)
    monkeypatch.setattr(export_web, "SOURCE", source)
    monkeypatch.setattr(export_web, "OUT", out)
    monkeypatch.setattr(export_web, "ROOT", tmp_path)

    export_web.main()

    result = json.loads(out.read_text(encoding="utf-8"))
    station = result["stations"][0]
    assert result["day"] == "2026-06-11"
    assert len(station["no2"]) == 24
    assert station["no2"][5] is None
    assert station["no2"][6] == 6.0
    assert station["pm10"] == [None] * 24  # no PM10 measured: stays empty, not zero
