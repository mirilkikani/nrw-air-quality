"""The UBA station list is missing on some days. The download must then try an earlier day."""
import pytest

import download_weather


def fake_answers(monkeypatch, answers):
    asked = []

    def get_json(session, url, params):
        asked.append(params["date_from"])
        return answers[min(len(asked), len(answers)) - 1]

    monkeypatch.setattr(download_weather, "get_json", get_json)
    return asked


def test_tries_the_day_before_when_the_list_is_missing(monkeypatch):
    good = {"stations": {"1": ["1", "DENW008"]}}
    asked = fake_answers(monkeypatch, [{"meta": {}}, {"stations": []}, good])
    assert download_weather.station_meta(None) == good
    assert len(asked) == 3
    assert asked == sorted(asked, reverse=True)


def test_stops_with_a_clear_message_when_no_day_has_a_list(monkeypatch):
    asked = fake_answers(monkeypatch, [{"meta": {}}])
    with pytest.raises(SystemExit, match="no station list"):
        download_weather.station_meta(None)
    assert len(asked) == 7
