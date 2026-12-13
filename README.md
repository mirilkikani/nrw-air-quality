# NRW Air Quality Monitor

Daily pipeline that joins official air quality data (NO2, PM10) for stations in
North Rhine-Westphalia with hourly weather, and forecasts tomorrow's pollution.

**Status:** in progress (Day 1: setup and licence notes).

## Planned
- Download air quality (Umweltbundesamt) and weather (Deutscher Wetterdienst)
- DuckDB + dbt models with data tests
- Forecast compared against simple baselines
- Streamlit dashboard with a map
- Daily refresh with GitHub Actions

## Data
Sources and terms: [docs/LICENCES.md](docs/LICENCES.md)

## Setup (Windows)
```
py -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
```
