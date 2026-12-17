"""Streamlit app: tomorrow's NO2 and PM10 forecast for 8 stations in NRW.

Reads app/forecast_tomorrow.csv, made by src/forecast.py.
Run:  streamlit run app/app.py
"""
from pathlib import Path

import pandas as pd
import pydeck as pdk
import streamlit as st

FILE = Path(__file__).parent / "forecast_tomorrow.csv"

st.set_page_config(page_title="NRW air quality forecast", layout="wide")


@st.cache_data
def load_forecast():
    data = pd.read_csv(FILE)
    data["hour"] = data["time_german"].str[11:13].astype(int)
    return data


def color(value, top):
    """Green for low, red for high, relative to the highest value of the day."""
    share = min(value / top, 1.0)
    return [int(255 * share), int(200 * (1 - share)) + 40, 60, 200]


data = load_forecast()
day = data["time_german"].iloc[0][:10]

st.title("Air quality forecast for NRW")
st.write(f"Forecast for **{day}**, hour by hour (German time).")

left, right = st.columns(2)
pollutant = left.radio("Pollutant", ["NO2", "PM10"], horizontal=True)
hour = right.slider("Hour of the day", 0, 23, 12, format="%d:00")

shown = data[(data["pollutant"] == pollutant) & (data["hour"] == hour)].copy()
top = data.loc[data["pollutant"] == pollutant, "forecast_ugm3"].max()
shown["color"] = shown["forecast_ugm3"].apply(color, top=top)
shown["label"] = shown["forecast_ugm3"].astype(str) + " µg/m³"

layer = pdk.Layer(
    "ScatterplotLayer",
    shown,
    get_position=["longitude", "latitude"],
    get_fill_color="color",
    get_radius=3000,
    radius_min_pixels=9,
    pickable=True,
)
view = pdk.ViewState(latitude=51.4, longitude=7.0, zoom=8)
tooltip = {"text": "{station_name}\n{label}"}
st.pydeck_chart(pdk.Deck(layers=[layer], initial_view_state=view, tooltip=tooltip))
st.caption(
    f"Colour: green = low, red = high. Scale for {pollutant}: 0 to {top} µg/m³ "
    "(the highest forecast value of the day)."
)

table = shown.sort_values("forecast_ugm3", ascending=False)
st.dataframe(
    table[["station_name", "forecast_ugm3"]].rename(
        columns={"station_name": "Station", "forecast_ugm3": f"{pollutant} µg/m³"}
    ),
    hide_index=True,
)

st.subheader("The whole day for one station")
station = st.selectbox("Station", sorted(shown["station_name"]))
curve = data[(data["station_name"] == station) & (data["pollutant"] == pollutant)]
st.line_chart(curve.set_index("hour")["forecast_ugm3"], y_label="µg/m³")

if not data["has_recent_data"].all():
    st.info(
        "A few rows use an older value because one measured hour was missing. "
        "Those forecasts are a little less reliable."
    )

st.markdown("---")
st.caption(
    "Model: gradient boosting, tested from 01.12.2025. Average error 7.08 µg/m³ "
    "for NO2 and 6.07 µg/m³ for PM10 (simple baselines: 11.62 and 8.65). "
    "It misses sudden PM10 peaks. "
    "Air data: Umweltbundesamt with data from the German state and federal "
    "networks. Weather: Open-Meteo.com (CC BY 4.0)."
)
