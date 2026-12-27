'use client';
import { useEffect, useId, useMemo, useState, useSyncExternalStore } from 'react';
import { HeroSky, sunTimes } from '@/components/HeroSky';
import forecast from '@/data/forecast.json';
import { copy, site, type Lang } from '@/data/site';
import { setHaze } from '@/motion/sky';

type Pollutant = 'no2' | 'pm10';
type Station = (typeof forecast.stations)[number];

const city = (name: string) => name.split(/[ -]/)[0];
const values = (s: Station, p: Pollutant) => s[p] as (number | null)[];
const dayMax = (p: Pollutant) =>
  Math.max(...forecast.stations.flatMap((s) => values(s, p).filter((v): v is number => v !== null)));

// First frame: the station with tomorrow's highest NO2, at sunset (the warmest light).
function firstMoment() {
  let best = { station: 0, v: -1 };
  forecast.stations.forEach((s, i) =>
    values(s, 'no2').forEach((v) => { if (v !== null && v > best.v) best = { station: i, v }; }),
  );
  const sunset = Math.min(23, Math.max(0, Math.round(sunTimes(forecast.day).set)));
  return { station: best.station, hour: sunset };
}

// Test error of my model against a simple baseline (docs: NO2 7.08 vs 11.62, PM10 6.07 vs 8.65).
const BETTER = { no2: Math.round((1 - 7.08 / 11.62) * 100), pm10: Math.round((1 - 6.07 / 8.65) * 100) };
// Same haze scale every day, so a clean day also looks clean.
const FULL = { no2: 40, pm10: 40 };
const START = firstMoment();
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

  const de = lang === 'de';
  const show = (v: number | null) => (v === null ? '–' : v.toFixed(1).replace('.', de ? ',' : '.'));
  const gas = pollutant === 'no2' ? 'NO₂' : 'PM10';
  const top = max || 1;
  const y = (v: number) => 90 - (76 * v) / top;
  let line = '';
  let pen = false;
  values(s, pollutant).forEach((v, h) => {
    if (v === null) { pen = false; return; }
    line += `${pen ? 'L' : 'M'}${h} ${y(v).toFixed(2)}`;
    pen = true;
  });
  const pick = (h: number) => { setPlaying(false); setHour(h); };

  return (
    <section className="hero" aria-labelledby={`${id}-h`}>
      <HeroSky
        day={forecast.day}
        hour={hour}
        haze={Math.min(1, (value ?? 0) / FULL[pollutant])}
        widest={show(max)}
        paused={still}
        onSlow={() => setStill(true)}
      />

      <div className="sh-top">
        <div className="sh-copy">
          <p className="sh-day">{t[age]} · {formatDay(forecast.day, lang)}</p>
          <h1 id={`${id}-h`} className="sh-title" data-reveal="up" data-intro>
            {de ? `Ich sage die Luft in ${city(s.name)} voraus.` : `I forecast the air over ${city(s.name)}.`}
          </h1>
          <p className="sh-lede">{t.by} <a href="#hire">{t.open}</a></p>
          <p className="sh-buttons">
            <a className="btn btn--fill" href="#how"><span>{t.how}</span></a>
            <a className="btn" href={site.github} rel="noopener"><span>GitHub</span></a>
          </p>
        </div>
        <div className="sh-stage">
          <p className="hero__num" aria-hidden="true">{show(value)}</p>
          <p className="sh-say">
            {value === null ? t.noData : `${show(value)} µg/m³ ${de ? '' : 'of '}${gas} ${de ? 'um' : 'at'} ${hh}:00, ${s.name}.`}
          </p>
        </div>
      </div>

      <div className="sh-ctl">
        <div className="sh-row">
          <div className="sh-cities" role="group" aria-label={t.cityLabel}>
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
          <select className="sh-station" aria-label={t.station} value={station} onChange={(e) => choose(Number(e.target.value))}>
            {forecast.stations.map((st, i) => <option key={st.code} value={i}>{st.name}</option>)}
          </select>
          {(['no2', 'pm10'] as const).map((p) => (
            <button key={p} type="button" className={`chip${pollutant === p ? ' is-on' : ''}`} aria-pressed={pollutant === p} onClick={() => setPollutant(p)}>
              {p === 'no2' ? 'NO₂' : 'PM10'}
            </button>
          ))}
          <button type="button" className="chip" onClick={() => setPlaying((on) => !on)}>{playing ? t.pause : t.play}</button>
          <button type="button" className="chip" onClick={() => setStill((v) => !v)}>
            {still ? (de ? 'Bewegung fortsetzen' : 'Resume motion') : (de ? 'Bewegung anhalten' : 'Pause motion')}
          </button>
        </div>

        <div className="sh-path">
          <svg viewBox="0 0 23 100" preserveAspectRatio="none" aria-hidden="true"><path d={line} /></svg>
          {value !== null && <i className="sh-sun" style={{ left: `${(hour / 23) * 100}%`, top: `${y(value)}%` }} />}
          {/* the sun itself is the hour slider */}
          <input
            className="sh-hour" type="range" min={0} max={23} step={1} value={hour}
            aria-label={t.hour} aria-valuetext={`${hh}:00, ${gas} ${value ?? 'no data'} ${t.unit}`}
            onChange={(e) => pick(Number(e.target.value))}
          />
        </div>
        <div className="sh-hrs" aria-hidden="true">
          {[0, 6, 12, 18, 23].map((h) => <span key={h} style={{ left: `${(h / 23) * 100}%` }}>{String(h).padStart(2, '0')}:00</span>)}
        </div>
        <p className="sh-proof">
          {de
            ? `Meine ${gas}-Vorhersage. Der Fehler meines Modells ist ${BETTER[pollutant]} % kleiner als bei einer einfachen Vergleichsmethode. ${picked ? '' : 'Start: die Station mit dem höchsten NO₂-Wert, bei Sonnenuntergang.'}`
            : `My model’s ${gas} forecast. Its error is ${BETTER[pollutant]}% lower than a simple baseline. ${picked ? '' : 'Opening on the station with the highest NO₂, at sunset.'}`}
        </p>
      </div>
    </section>
  );
}

function formatDay(day: string, lang: Lang) {
  return new Date(`${day}T12:00:00`).toLocaleDateString(lang === 'de' ? 'de-DE' : 'en-GB', {
    weekday: 'long', day: 'numeric', month: 'long',
  });
}
