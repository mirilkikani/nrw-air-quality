# Where is the model wrong?

Test period: from 01.12.2025. MAE in µg/m³, lower is better.

## Error per station (hardest first)

| pollutant | station_name | test_hours | average_ugm3 | mae_same_as_yesterday | mae_model |
|---|---|---|---|---|---|
| NO2 | Dortmund Brackeler Straße | 8000 | 32.27 | 14.55 | 8.79 |
| NO2 | Düsseldorf Corneliusstraße | 8025 | 29.74 | 12.0 | 7.96 |
| NO2 | Köln Turiner Straße | 8027 | 25.48 | 10.4 | 7.6 |
| NO2 | Essen-Schuir (LANUV) | 7099 | 18.21 | 10.67 | 6.88 |
| NO2 | Düsseldorf-Lörick | 7534 | 16.54 | 8.64 | 6.15 |
| NO2 | Köln-Rodenkirchen | 7943 | 16.96 | 8.17 | 6.14 |
| NO2 | Essen-Ost Steeler Straße | 7941 | 23.1 | 9.86 | 6.13 |
| NO2 | Dortmund-Eving | 7950 | 18.5 | 9.2 | 5.88 |
| PM10 | Köln Turiner Straße | 8942 | 18.37 | 9.34 | 7.03 |
| PM10 | Dortmund-Eving | 8801 | 17.8 | 9.01 | 6.68 |
| PM10 | Dortmund Brackeler Straße | 8866 | 17.6 | 8.2 | 6.03 |
| PM10 | Düsseldorf Corneliusstraße | 8949 | 17.41 | 7.58 | 5.5 |
| PM10 | Essen-Ost Steeler Straße | 8921 | 15.2 | 6.94 | 5.25 |
| PM10 | Düsseldorf-Lörick | 8904 | 13.89 | 6.35 | 4.89 |
| PM10 | Köln-Rodenkirchen | 8957 | 13.13 | 5.46 | 4.37 |

## Error per hour of the day (German time)

| local_hour | NO2_model | NO2_same_as_yesterday | PM10_model | PM10_same_as_yesterday |
|---|---|---|---|---|
| 0 | 8.18 | 12.28 | 5.47 | 7.36 |
| 1 | 7.53 | 11.3 | 5.09 | 6.66 |
| 2 | 6.84 | 10.37 | 5.11 | 6.43 |
| 3 | 6.44 | 9.63 | 5.11 | 6.49 |
| 4 | 6.3 | 9.39 | 4.88 | 6.24 |
| 5 | 6.84 | 9.77 | 4.91 | 6.32 |
| 6 | 7.09 | 10.82 | 5.3 | 6.88 |
| 7 | 7.12 | 11.45 | 6.24 | 8.36 |
| 8 | 7.07 | 11.17 | 7.38 | 10.13 |
| 9 | 6.59 | 10.26 | 6.67 | 9.09 |
| 10 | 6.09 | 9.28 | 6.81 | 9.48 |
| 11 | 5.75 | 8.53 | 6.8 | 9.13 |
| 12 | 5.41 | 8.18 | 6.07 | 8.15 |
| 13 | 5.32 | 8.17 | 6.03 | 8.12 |
| 14 | 5.32 | 8.04 | 6.13 | 8.29 |
| 15 | 5.67 | 8.7 | 5.67 | 7.73 |
| 16 | 5.95 | 9.3 | 5.42 | 7.37 |
| 17 | 6.67 | 9.89 | 5.37 | 7.07 |
| 18 | 7.38 | 10.62 | 5.35 | 6.98 |
| 19 | 7.79 | 11.3 | 5.32 | 7.05 |
| 20 | 8.56 | 12.36 | 5.35 | 7.02 |
| 21 | 8.93 | 13.03 | 5.29 | 7.11 |
| 22 | 9.19 | 13.53 | 5.26 | 7.01 |
| 23 | 8.51 | 13.04 | 5.27 | 6.86 |

## Five worst days (all stations together)

| pollutant | day | real_average | forecast_average | mae_model |
|---|---|---|---|---|
| NO2 | 10.03.2026 | 37.51 | 39.76 | 16.37 |
| NO2 | 23.03.2026 | 47.07 | 33.25 | 15.34 |
| NO2 | 27.09.2026 | 35.07 | 22.99 | 15.23 |
| NO2 | 06.03.2026 | 43.78 | 33.08 | 14.71 |
| NO2 | 07.03.2026 | 47.39 | 36.43 | 13.71 |
| PM10 | 10.03.2026 | 49.39 | 26.73 | 27.93 |
| PM10 | 25.01.2026 | 50.7 | 25.71 | 24.98 |
| PM10 | 09.03.2026 | 57.39 | 34.64 | 24.33 |
| PM10 | 07.03.2026 | 45.77 | 26.61 | 19.16 |
| PM10 | 24.03.2026 | 42.97 | 24.55 | 18.6 |
