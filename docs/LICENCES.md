# Data sources and terms

Checked on 13.12.2026.

## Air quality: Umweltbundesamt (UBA) Air Data API
- Docs: https://www.umweltbundesamt.de/sites/default/files/medien/358/dokumente/schnittstellenbeschreibung_luftdaten_api_v4.pdf
- Base URL: https://luftdaten.umweltbundesamt.de/api-proxy/
- API key: none mentioned in the docs
- Required source line: "Umweltbundesamt mit Daten der Messnetze der Länder und des Bundes"
- Licence: the interface document names no licence and states no rule on commercial use
- Note: current-year values are preliminary and can change after quality checks

## Weather: Open-Meteo (Historical Forecast API)
- API: https://historical-forecast-api.open-meteo.com/v1/forecast (no API key)
- Terms (checked 14.12.2026): https://open-meteo.com/en/terms
- Free for non-commercial use only; fewer than 10,000 calls per day
- Licence: CC BY 4.0
- Source line: "Weather data by Open-Meteo.com"
- Values come from weather models, not from measurements at the station
- Limitation: archived forecasts are likely closer to reality than a true
  one-day-ahead forecast

## Why not Bright Sky (first choice)
On 14.12.2026 the Bright Sky API returned "Internal Server Error" on test calls.
