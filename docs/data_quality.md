# Data quality report

Period (UTC): 2023-12-31 23:00:00 to 2026-12-12 22:00:00 (25848 hours).
Values in µg/m³. Created by `src/quality_report.py`.

## Completeness per station

| station | pollutant | hours | complete_pct | longest_gap_h | average | maximum |
|---|---|---|---|---|---|---|
| Dortmund-Eving | NO2 | 24768 | 95.8 | 28 | 18.5 | 82.0 |
| Dortmund-Eving | PM10 | 25675 | 99.3 | 45 | 17.3 | 235.0 |
| Essen-Ost Steeler Straße | NO2 | 24778 | 95.9 | 29 | 22.8 | 112.0 |
| Essen-Ost Steeler Straße | PM10 | 25678 | 99.3 | 31 | 15.7 | 307.0 |
| Köln-Rodenkirchen | NO2 | 24706 | 95.6 | 53 | 17.2 | 131.0 |
| Köln-Rodenkirchen | PM10 | 25686 | 99.4 | 53 | 12.8 | 101.0 |
| Düsseldorf-Lörick | NO2 | 24490 | 94.7 | 74 | 16.3 | 114.0 |
| Düsseldorf-Lörick | PM10 | 25725 | 99.5 | 19 | 14.0 | 461.0 |
| Düsseldorf Corneliusstraße | NO2 | 24910 | 96.4 | 25 | 31.1 | 127.0 |
| Düsseldorf Corneliusstraße | PM10 | 25770 | 99.7 | 13 | 17.4 | 294.0 |
| Dortmund Brackeler Straße | NO2 | 24571 | 95.1 | 119 | 31.8 | 152.0 |
| Dortmund Brackeler Straße | PM10 | 25662 | 99.3 | 47 | 16.5 | 215.0 |
| Köln Turiner Straße | NO2 | 24248 | 93.8 | 793 | 26.1 | 141.0 |
| Köln Turiner Straße | PM10 | 25721 | 99.5 | 35 | 16.9 | 413.0 |
| Essen-Schuir (LANUV) | NO2 | 24260 | 93.9 | 99 | 19.0 | 110.0 |
| Essen-Schuir (LANUV) | PM10 | 0 | 0.0 | 25848 | - | - |

## Five highest hours

| station_name | pollutant | hour_utc | ugm3 |
|---|---|---|---|
| Düsseldorf-Lörick | PM10 | 2026-07-21 06:00:00 | 461.0 |
| Köln Turiner Straße | PM10 | 2025-05-09 11:00:00 | 413.0 |
| Köln Turiner Straße | PM10 | 2025-04-02 08:00:00 | 409.0 |
| Köln Turiner Straße | PM10 | 2025-04-02 12:00:00 | 398.0 |
| Düsseldorf-Lörick | PM10 | 2026-07-21 05:00:00 | 395.0 |

Of these, 0 fall on 31 December or 1 January.
