# NRW Air Quality Monitor

What will the air be like tomorrow in the Ruhr area? This project downloads official air quality data and weather, checks it, trains a model, and forecasts NO2 and PM10 for every hour of tomorrow at 8 stations in North Rhine-Westphalia.

**Live site (English and German): [nrw-air-quality.vercel.app](https://nrw-air-quality.vercel.app)**

![Home page: tomorrow's NO2 forecast for Düsseldorf, with city and pollutant choice and an hour-by-hour line](docs/screenshot.png)

## Results

Average miss (MAE) in µg/m³, lower is better. Tested on every hour from 1 December 2025 to 12 December 2026, which the model never saw in training.

| Pollutant | Test hours | Same as 2 days earlier | Model | Better by |
|---|---|---|---|---|
| NO2 | 62,355 | 11.62 | **7.08** | 39.1% |
| PM10 | 62,297 | 8.65 | **6.07** | 29.8% |

The model is weakest on sudden PM10 peaks. On 25 January 2026 the stations measured 50.7 on average and it forecast 20.4.

More detail: [model](docs/results_model.md), [baselines](docs/results_baselines.md), [error per station, hour and day](docs/results_evaluation.md), [data quality](docs/data_quality.md).

## Tableau dashboard

**[Can you breathe today? (Tableau Public)](https://public.tableau.com/app/profile/mirl.kikani/viz/Canyoubreathetoday/Dashboard1)**

A dark map of the 8 stations and NO2 month by month. Click a station to filter the trend. Data: the same pipeline, exported with [tableau/export_tableau.py](tableau/export_tableau.py). The short explanations on the dashboard were written with AI from the data. They are fixed text, not generated live.

- The two highest stations average about 31 µg/m³ NO2, almost double the lowest (16).
- Days with little wind average 28, windy days 17.
- At 7 am, weekdays average 29 and weekends 18.

## How it works

```
Umweltbundesamt (NO2, PM10)  ─┐
                              ├─> DuckDB ─> dbt ─> model ─> JSON files ─> website
Open-Meteo (weather)         ─┘   raw       clean   scikit-   checked      Next.js
                                  tables    tables  learn     first
```

1. **Download.** Hourly values since 1 January 2024. Finished months are kept, recent ones are downloaded again because they can still change.
2. **Clean and test.** dbt turns the raw tables into one row per station and hour, all in UTC, and runs 11 data tests.
3. **Train.** One gradient boosting model per pollutant. Inputs: past pollution (at least 48 hours old), weather, hour, weekday, month and station.
4. **Forecast.** Every hour of tomorrow, for each station.
5. **Check and publish.** A last script stops the update if the day is wrong, a station is missing or values look broken. The site then keeps its last good data.

A GitHub Actions job ([daily-refresh.yml](.github/workflows/daily-refresh.yml)) runs all of this every morning. It then rebuilds [mirilkikani.com](https://www.mirilkikani.com), which shows the forecast on its first screen.

## What went wrong

**My first model could see the future.** It used the value from 24 hours before. But tomorrow is forecast today, and for most of tomorrow's hours that value does not exist yet. I moved the limit to 48 hours. The miss grew from 6.95 to 7.08 for NO2 and from 5.68 to 6.07 for PM10. The worse numbers are the true ones, so those are published. A test now fails if anything newer than 48 hours reaches the model.

**The live site showed an old forecast.** On 23 December it still said 18 December, because every update was done by hand. That is why the daily job and the check before publishing exist.

**The first weather source was down.** The Bright Sky API returned server errors, so the weather comes from Open-Meteo.

**I counted the tests wrong.** I wrote "15 dbt tests". It was 11 tests and 4 models.

**A loading screen made the site slow.** On a throttled phone the page took 6.5 seconds. I removed it.

## Limits

- The test uses archived weather forecasts, which are probably closer to reality than a forecast made the day before. Real life will be a bit worse.
- Essen-Schuir does not measure PM10, so it has no PM10 forecast.
- UBA values for the current year are preliminary and can still change.
- The other countries on the site are CAMS model values, not measurements and not my model.

## Run it yourself (Windows)

```
py -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt

python src/download_uba.py
python src/download_weather.py
python src/load_raw.py
dbt build --project-dir dbt --profiles-dir dbt
python src/train_model.py
python src/forecast.py
```

The first download covers three years and can take over an hour. No API keys are needed.

Reports: `python src/quality_report.py`, `python src/baselines.py`, `python src/evaluate.py`.

Tests: `pytest` (39 tests, a few seconds, no downloads).

Website data: `export_web.py`, `export_countries.py`, `export_history.py` and `export_check.py` in `src/`, then `python src/check_web_data.py`. To start the site, see [web/README.md](web/README.md).

## Folders

| Folder | What is inside |
|---|---|
| `src/` | Python pipeline |
| `dbt/` | Clean tables and data tests |
| `tests/` | pytest tests |
| `docs/` | Result reports and data licences |
| `web/` | Website (Next.js, TypeScript) |
| `app/` | First version of the app (Streamlit) |

## Data sources

- Air quality: Umweltbundesamt mit Daten der Messnetze der Länder und des Bundes
- Weather: [Weather data by Open-Meteo.com](https://open-meteo.com) (CC BY 4.0, free for non-commercial use)
- Other countries: CAMS, via Open-Meteo

Terms: [docs/LICENCES.md](docs/LICENCES.md)

## Contact

Miril Kikani, [LinkedIn](https://www.linkedin.com/in/mirilkikani). I am looking for a working student role or internship in data, anywhere in Germany, hybrid or remote.
