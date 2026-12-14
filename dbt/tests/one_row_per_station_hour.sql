-- A test fails if it returns rows: here, duplicated station-hours.
select station_code, hour_utc
from {{ ref('mart_station_hour') }}
group by station_code, hour_utc
having count(*) > 1
