'use client';
import { useEffect, useId, useMemo, useState, useSyncExternalStore } from 'react';
import { AirDots } from '@/components/AirDots';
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

// Dots per pollutant: 0.1 µg each, or more per dot when tomorrow is so dirty that the screen would be full.
const MOST = 1200;
const perDot = (p: Pollutant) => Math.max(1, Math.ceil((dayMax(p) * 10) / MOST)) / 10;

const START = worstMoment();
const KEY = 'nrw-air-station';

// The visitor's city from an earlier visit (this browser only, nothing is sent anywhere). -1 = none.
function readSaved() {
  try { return forecast.stations.findIndex((st) => st.code === localStorage.getItem(KEY)); } catch { return -1; }
}
const noSubscribe = () => () => {};

// Is the forecast really for tomorrow? The page is static, so only the visitor's clock can tell (German date).
function forecastAge(): 'label' | 'labelToday' | 'labelOld' {
  const day = (shift: number) => new Date(Date.now() + shift * 86_400_000).toLocaleDateString('sv-SE', { timeZone: 'Europe/Berlin' });
  return forecast.day >= day(1) ? 'label' : forecast.day === day(0) ? 'labelToday' : 'labelOld';
}

export function SkyHero({ lang }: { lang: Lang }) {
  const t = copy[lang].hero;
  const saved = useSyncExternalStore(noSubscribe, readSaved, () => -1);
  const age = useSyncExternalStore(noSubscribe, forecastAge, () => 'label' as const);
  const [own, setOwn] = useState<number | null>(null);
  const picked = own !== null || saved >= 0;
  const station = own ?? (saved >= 0 ? saved : START.station);
  const [pollutant, setPollutant] = useState<Pollutant>('no2');
  const [hour, setHour] = useState(START.hour);
  const [playing, setPlaying] = useState(false);
  const id = useId();

  const choose = (i: number) => {
    setOwn(i);
    try { localStorage.setItem(KEY, forecast.stations[i].code); } catch { /* ignore */ }
  };
  const cities = useMemo(() => [...new Set(forecast.stations.map((st) => city(st.name)))], []);

  const s = forecast.stations[station];
  const value = values(s, pollutant)[hour];
  const max = useMemo(() => dayMax(pollutant), [pollutant]);
  const haze = value === null ? 0 : value / max;

  useEffect(() => { setHaze(haze); }, [haze]);

  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => setHour((h) => (h + 1) % 24), 800);
    return () => clearInterval(timer);
  }, [playing]);

  const hh = String(hour).padStart(2, '0');
  const label = pollutant === 'no2' ? 'NO2' : 'PM10';

  return (
    <section className="hero" aria-labelledby={`${id}-h`}>
      <AirDots count={Math.round((value ?? 0) / perDot(pollutant))} max={MOST} />
      <p className="hero__day" data-reveal="fade" data-intro>
        {t[age]} · {formatDay(forecast.day, lang)}
      </p>
      <p className="hero__by" data-reveal="fade" data-intro data-delay="0.1">
        {t.by} <a href="#hire">{t.open}</a> · <a href="#how">{t.how}</a>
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

      <div className="hero__cities" role="group" aria-label={t.cityLabel} data-reveal="fade" data-intro data-delay="0.25">
        <p className="hero__why">{picked ? t.chosen : t.worst}</p>
        {cities.map((c) => {
          const first = forecast.stations.findIndex((st) => city(st.name) === c && values(st, pollutant).some((v) => v !== null));
          const on = city(s.name) === c;
          return (
            <button key={c} type="button" className={`chip${on ? ' is-on' : ''}`} aria-pressed={on} onClick={() => choose(first < 0 ? 0 : first)}>
              {c}
            </button>
          );
        })}
      </div>

      <div className="hero__controls" data-reveal="fade" data-intro data-delay="0.3">
        <label className="field">
          <span className="field__label">{t.station}</span>
          <select value={station} onChange={(e) => choose(Number(e.target.value))}>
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
        <button type="button" className="hours__play" onClick={() => setPlaying((on) => !on)}>{playing ? t.pause : t.play}</button>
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
          onChange={(e) => { setPlaying(false); setHour(Number(e.target.value)); }}
          aria-valuetext={`${hh}:00, ${label} ${value ?? 'no data'} ${t.unit}`}
          style={{ '--p': hour / 23 } as React.CSSProperties}
        />
        <div className="hours__scale" aria-hidden="true"><span>00</span><span>06</span><span>12</span><span>18</span><span>23</span></div>
      </div>

      <p className="hero__foot">{s.name} · {hh}:00 · {t.relative}{value !== null && <> {t.dots.replace('{x}', String(perDot(pollutant)).replace('.', lang === 'de' ? ',' : '.')).replace('{p}', label)}</>}</p>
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
