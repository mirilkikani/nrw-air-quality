'use client';
import { useEffect, useId, useMemo, useState, useSyncExternalStore } from 'react';
import { HeroSky } from '@/components/HeroSky';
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

// Same haze scale every day, so a clean day also looks clean.
const FULL = { no2: 40, pm10: 40 };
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
  const [still, setStill] = useState(false);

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
      <HeroSky
        day={forecast.day}
        hour={hour}
        haze={Math.min(1, (value ?? 0) / FULL[pollutant])}
        widest={max.toFixed(1)}
        paused={still}
        onSlow={() => setStill(true)}
      />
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
          <span className="hero__num">{value === null ? '–' : value.toFixed(1).replace('.', lang === 'de' ? ',' : '.')}</span>
          <span className="hero__unit">{t.unit}<br />{label}</span>
        </p>
        <SunPath
          series={values(s, pollutant)}
          max={max}
          hour={hour}
          onHour={(h) => { setPlaying(false); setHour(h); }}
          id={`${id}-hour`}
          text={`${hh}:00, ${label} ${value ?? 'no data'} ${t.unit}`}
        />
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
        <button type="button" className="herosky__pause" onClick={() => setStill((v) => !v)}>
          {still ? (lang === 'de' ? 'Bewegung fortsetzen' : 'Resume motion') : (lang === 'de' ? 'Bewegung anhalten' : 'Pause motion')}
        </button>
      </div>

      <p className="hero__foot">{s.name} · {hh}:00 · {t.relative}</p>
    </section>
  );
}

// The sun's path through tomorrow: the 24 hourly values as a line, the sun on the chosen hour.
function SunPath({ series, max, hour, onHour, id, text }: { series: (number | null)[]; max: number; hour: number; onHour: (h: number) => void; id: string; text: string }) {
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
    <div className="curve">
      <svg viewBox="0 0 23 100" preserveAspectRatio="none" aria-hidden="true">
        <line x1="0" x2="23" y1="92" y2="92" className="curve__base" />
        <path d={d} className="curve__line" />
      </svg>
      {v !== null && <span className="curve__sun" style={{ left: `${(hour / 23) * 100}%`, top: `${y(v)}%` }} />}
      {/* the sun itself is the hour slider */}
      <input id={id} className="curve__drag" type="range" min={0} max={23} step={1} value={hour} aria-valuetext={text} onChange={(e) => onHour(Number(e.target.value))} />
      <span className="curve__ticks" aria-hidden="true"><span>00</span><span>06</span><span>12</span><span>18</span><span>23</span></span>
    </div>
  );
}

function formatDay(day: string, lang: Lang) {
  return new Date(`${day}T12:00:00`).toLocaleDateString(lang === 'de' ? 'de-DE' : 'en-GB', {
    weekday: 'long', day: 'numeric', month: 'long',
  });
}
