-- One row per station and hour: pollution + weather + station.
with air as (
    select
        station_code,
        hour_utc,
        max(ugm3) filter (where pollutant = 'NO2') as no2_ugm3,
        max(ugm3) filter (where pollutant = 'PM10') as pm10_ugm3
    from {{ ref('stg_air') }}
    group by station_code, hour_utc
)

select
    air.station_code,
    stations.station_name,
    stations.latitude,
    stations.longitude,
    air.hour_utc,
    air.no2_ugm3,
    air.pm10_ugm3,
    weather.temperature_c,
    weather.humidity_pct,
    weather.rain_mm,
    weather.wind_kmh,
    weather.wind_direction_deg,
    weather.pressure_hpa,
    weather.cloud_pct
from air
left join {{ ref('stg_weather') }} as weather
    using (station_code, hour_utc)
left join {{ ref('stg_stations') }} as stations
    using (station_code)
