# Model results

Test period: from 01.12.2025. MAE in µg/m³, lower is better.
Same test hours for model and baseline.

| pollutant | train_hours | test_hours | mae_same_as_yesterday | mae_model | improvement_pct |
|---|---|---|---|---|---|
| NO2 | 115618 | 62519 | 10.45 | 6.95 | 33.5 |
| PM10 | 114531 | 62340 | 7.55 | 5.68 | 24.8 |

Note: the weather inputs are archived forecasts, which are probably
closer to reality than a true forecast made the day before.
