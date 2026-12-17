# Model results

Test period: from 01.12.2025. MAE in µg/m³, lower is better.
Same test hours for model and baseline.

| pollutant | train_hours | test_hours | mae_same_as_2_days_earlier | mae_model | improvement_pct |
|---|---|---|---|---|---|
| NO2 | 115503 | 62355 | 11.62 | 7.08 | 39.1 |
| PM10 | 114470 | 62297 | 8.65 | 6.07 | 29.8 |

Note: the weather inputs are archived forecasts, which are probably
closer to reality than a true forecast made the day before.
