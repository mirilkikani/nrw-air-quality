'use client';
import { useEffect, useId, useMemo, useState } from 'react';
import forecast from '@/data/forecast.json';
import { copy, type Lang } from '@/data/site';
import { setHaze } from '@/motion/sky';

type Pollutant = 'no2' | 'pm10';
type Station = (typeof forecast.stations)[number];

const city = (name: string) => name.split(/[ -]/)[0];
const values = (s: Station, p: Pollutant) => s[p] as (number | null)[];
const dayMax = (p: Pollutant) =>
  Math.max(...forecast.stations.flatMap((s) => values(s, p).filter((v): v is number => v !== null)));

// First frame = the strongest frame: the station and hour with tomorrow's highest NO2.
function worstMoment() {
  let best = { station: 0, hour: 0, v: -1 };
  forecast.stations.forEach((s, i) =>
    values(s, 'no2').forEach((v, h) => { if (v !== null && v > best.v) best = { station: i, hour: h, v }; }),
  );
  return best;
}

export function SkyHero({ lang }: { lang: Lang }) {
  const t = copy[lang].hero;
  const start = useMemo(worstMoment, []);
  const [station, setStation] = useState(start.station);
  const [pollutant, setPollutant] = useState<Pollutant>('no2');
  const [hour, setHour] = useState(start.hour);
  const id = useId();

  const s = forecast.stations[station];
  const value = values(s, pollutant)[hour];
  const max = useMemo(() => dayMax(pollutant), [pollutant]);
  const haze = value === null ? 0 : value / max;

  useEffect(() => { setHaze(haze); }, [haze]);

  const hh = String(hour).padStart(2, '0');
  const label = pollutant === 'no2' ? 'NO2' : 'PM10';

  return (
    <section className="hero" aria-labelledby={`${id}-h`}>
      <p className="hero__day" data-reveal="fade" data-intro>
        {t.label} · {formatDay(forecast.day, lang)}
      </p>

      <h1 id={`${id}-h`} className="hero__city" data-reveal="up" data-intro>
        {city(s.name)}
        <span className="sr-only">: {label} {value ?? '–'} {t.unit} at {hh}:00</span>
      </h1>

      <div className="hero__main">
        <p className="hero__value" aria-hidden="true">
          {value === null ? '–' : value.toFixed(1).replace('.', lang === 'de' ? ',' : '.')}
          <span className="hero__unit">{t.unit}<br />{label}</span>
        </p>
        <SunPath series={values(s, pollutant)} max={max} hour={hour} />
      </div>
      {value === null && <p className="hero__note">{t.noData}</p>}

      <div className="hero__controls" data-reveal="fade" data-intro data-delay="0.25">
        <label className="field">
          <span className="field__label">{t.station}</span>
          <select value={station} onChange={(e) => setStation(Number(e.target.value))}>
            {forecast.stations.map((st, i) => <option key={st.code} value={i}>{st.name}</option>)}
          </select>
        </label>

        <fieldset className="field field--toggle">
          <legend className="field__label">{t.pollutant}</legend>
          {(['no2', 'pm10'] as const).map((p) => (
            <label key={p} className={pollutant === p ? 'is-on' : undefined}>
              <input type="radio" name={`${id}-p`} value={p} checked={pollutant === p} onChange={() => setPollutant(p)} />
              {p === 'no2' ? 'NO2' : 'PM10'}
            </label>
          ))}
        </fieldset>
      </div>

      <div className="hours" data-reveal="fade" data-intro data-delay="0.35">
        <label htmlFor={`${id}-hour`} className="field__label">
          {t.hour} <output htmlFor={`${id}-hour`} className="hours__now">{hh}:00</output>
          <span className="hours__hint"> · {t.sliderHint}</span>
        </label>
        <input
          id={`${id}-hour`}
          className="hours__range"
          type="range"
          min={0}
          max={23}
          step={1}
          value={hour}
          onChange={(e) => setHour(Number(e.target.value))}
          aria-valuetext={`${hh}:00, ${label} ${value ?? 'no data'} ${t.unit}`}
          style={{ '--p': hour / 23 } as React.CSSProperties}
        />
        <div className="hours__scale" aria-hidden="true"><span>00</span><span>06</span><span>12</span><span>18</span><span>23</span></div>
      </div>

      <p className="hero__foot">{s.name} · {hh}:00 · {t.relative}</p>
    </section>
  );
}

// The sun's path through tomorrow: the 24 hourly values as a line, the sun on the chosen hour.
function SunPath({ series, max, hour }: { series: (number | null)[]; max: number; hour: number }) {
  const y = (v: number) => 8 + 84 * (1 - v / max);
  let d = '';
  let pen = false;
  series.forEach((v, h) => {
    if (v === null) { pen = false; return; }
    d += `${pen ? 'L' : 'M'}${h} ${y(v).toFixed(2)}`;
    pen = true;
  });
  const v = series[hour];
  return (
    <div className="curve" aria-hidden="true">
      <svg viewBox="0 0 23 100" preserveAspectRatio="none">
        <line x1="0" x2="23" y1="92" y2="92" className="curve__base" />
        <path d={d} className="curve__line" />
      </svg>
      {v !== null && <span className="curve__sun" style={{ left: `${(hour / 23) * 100}%`, top: `${y(v)}%` }} />}
      <span className="curve__ticks"><span>00</span><span>12</span><span>23</span></span>
    </div>
  );
}

function formatDay(day: string, lang: Lang) {
  return new Date(`${day}T12:00:00`).toLocaleDateString(lang === 'de' ? 'de-DE' : 'en-GB', {
    weekday: 'long', day: 'numeric', month: 'long',
  });
}
