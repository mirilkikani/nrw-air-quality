-- One row per station, pollutant and hour, only hours with a value.
-- UBA times are CET (UTC+1) all year, so subtract 1 hour to get UTC.
-- hour_utc is the START of the measured hour.
select
    station_code,
    pollutant,
    cast(date_start as timestamp) - interval 1 hour as hour_utc,
    value as ugm3
from {{ source('raw', 'raw_air') }}
where value is not null
