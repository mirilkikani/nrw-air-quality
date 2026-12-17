# Build Brief: NRW Air

Date: 2026-12-17 · Route: Award · Status: waiting for go

## Basics
| Field | Answer |
|---|---|
| What it is for | Tomorrow's NO2 and PM10 forecast for 8 NRW stations (own trained model), 3 years of NRW history, and a world view of 8 countries (CAMS model data via Open-Meteo). Portfolio piece for data jobs in Germany. |
| Who visits | 1. Recruiters for data jobs in Germany. 2. People living in NRW. |
| Main action | Pick a city and see tomorrow's air. For recruiters: a clear GitHub / contact button. |
| Pages | Home (3D globe + NRW map + forecast), History (NRW, 3 years), Ranking (animated "race" of cities, European AQI colours), Forecast check ("how good was yesterday?"), Tips, About & Research, Questions (FAQ), Credits. No advertising section. |
| Language | both: English first, DE/EN switch. Claude writes the German, Miril checks it; the About page states his German level honestly. |
| Stack | New Next.js site in `web/` inside this repo. The Python pipeline writes small JSON files that the site reads. |
| Goes live on | Vercel Hobby (free, non-commercial), address like `nrw-air.vercel.app`. Miril signs up and clicks Deploy himself. |
| Effort | full polish, over several sessions |
| Images | free stock photos for city headers; maps and charts made from the data |
| Project folder | `E:\PROJECTS\nrw-air-quality\web` |

## What he already has
- Logo: none
- Photos: none
- Text: real results (test MAE NO2 7.08, PM10 6.07; baselines 11.62 and 8.65), data quality and evaluation reports in `docs/`
- Placeholders (to replace before launch): logo, city header photos, contact links

## Data
- NRW: own model forecast (`src/forecast.py`) and measured history from UBA (2024-01-01 onwards). Weather: Open-Meteo (CC BY 4.0).
- Countries: India, Germany, Netherlands, France, Poland, Italy, UK, USA; 3-5 big cities each (Germany = the NRW stations). Forecast + ranking only, no history. Source: Open-Meteo Air Quality API (CAMS). Must say clearly: model values, not measurements. Credit both CAMS and Open-Meteo.
- Ranking colours follow the official European Air Quality Index bands.

## Inspiration (ideas only, no copied design or text)
- aqicn.org: map on the home page, "find another city", AQI colours (own style and shading)
- UBA Luftdaten: tips page, station pages
- CAMS: forecast plots, reference content

## Route choices
Award: 3D/WebGL = yes (one globe on the home page only) · Motion = bold on home and page transitions, calm on data pages · Concept = (picked inside awwwards)

## Open points
- Which UBA tips are useful for the Tips page (Claude reviews them before writing it)
- Exact city list per country
- GitHub Actions to refresh the JSON files daily (Day 12)
