select
    code as station_code,
    name as station_name,
    latitude,
    longitude
from {{ source('raw', 'raw_stations') }}
