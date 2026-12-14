-- A concentration below zero is impossible.
select *
from {{ ref('stg_air') }}
where ugm3 < 0
