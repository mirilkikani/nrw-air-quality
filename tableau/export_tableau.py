"""Two small CSV files for the Tableau dashboard, from the dbt mart. German day = UTC + 1 h.

Run after dbt build:  python tableau/export_tableau.py
"""
import duckdb

con = duckdb.connect("data/air.duckdb", read_only=True)

# One row per station and day.
con.sql("""
    select station_name, latitude, longitude,
           cast(hour_utc + interval 1 hour as date) as day,
           round(avg(no2_ugm3), 1) as no2, round(avg(pm10_ugm3), 1) as pm10,
           round(avg(wind_kmh), 1) as wind_kmh, round(sum(rain_mm), 1) as rain_mm,
           round(avg(temperature_c), 1) as temperature_c
    from mart_station_hour
    group by all
    having count(no2_ugm3) >= 18 or count(pm10_ugm3) >= 18
    order by station_name, day
""").write_csv("tableau/air_daily.csv")

# The typical day: average per station, weekday type and hour.
con.sql("""
    select station_name,
           case when isodow(hour_utc + interval 1 hour) >= 6 then 'Weekend' else 'Weekday' end as day_type,
           hour(hour_utc + interval 1 hour) as hour,
           round(avg(no2_ugm3), 1) as no2, round(avg(pm10_ugm3), 1) as pm10
    from mart_station_hour
    group by all
    order by all
""").write_csv("tableau/air_hourly.csv")
