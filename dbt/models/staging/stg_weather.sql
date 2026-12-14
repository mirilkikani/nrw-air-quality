-- One row per station and hour, times in UTC.
-- Open-Meteo gives rain for the hour BEFORE the time stamp,
-- so hour_utc (start of the hour) is the time stamp minus 1 hour.
select
    station_code,
    cast(time as timestamp) - interval 1 hour as hour_utc,
    temperature_2m as temperature_c,
    relative_humidity_2m as humidity_pct,
    precipitation as rain_mm,
    wind_speed_10m as wind_kmh,
    wind_direction_10m as wind_direction_deg,
    pressure_msl as pressure_hpa,
    cloud_cover as cloud_pct
from {{ source('raw', 'raw_weather') }}
