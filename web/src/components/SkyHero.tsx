'use client';
import { useEffect, useId, useMemo, useState, useSyncExternalStore } from 'react';
import { HeroSky, sunTimes } from '@/components/HeroSky';
import forecast from '@/data/forecast.json';
import { copy, type Lang } from '@/data/site';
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

export function SkyHero({ lang }: { lang: Lang }) {
  const t = copy[lang].hero;
  const saved = useSyncExternalStore(noSubscribe, readSaved, () => -1);
  const [own, setOwn] = useState<number | null>(null);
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
          <h1 id={`${id}-h`} className="sh-title" data-reveal="up" data-intro>
            {de ? `Ich sage die Luftqualität in ${city(s.name)} voraus.` : `I forecast the air over ${city(s.name)}.`}
          </h1>
          <p className="sh-lede">
            {de
              ? 'Die Luft von morgen, Stunde für Stunde, an 8 Messstationen in 4 Städten in NRW, aus amtlichen Luft- und Wetterdaten.'
              : 'Tomorrow’s air, hour by hour, at 8 stations in 4 NRW cities, built from official air and weather data.'}
          </p>
          <p className="sh-facts">
            {de ? 'Ein Projekt von' : 'A project by'} <a className="sh-by" href="https://www.mirilkikani.com">Miril Kikani</a>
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
          <label className="sh-pick">
            <span>{de ? '1. Stadt wählen' : '1. Choose your city'}</span>
            <select className="sh-station" value={station} onChange={(e) => choose(Number(e.target.value))}>
              {cities.map((c) => (
                <optgroup key={c} label={c}>
                  {forecast.stations.map((st, i) => (city(st.name) === c ? <option key={st.code} value={i}>{st.name}</option> : null))}
                </optgroup>
              ))}
            </select>
          </label>
          <div className="sh-pick" role="group" aria-label={de ? 'Messwert' : 'What to show'}>
            <span aria-hidden="true">{de ? '2. Was anzeigen' : '2. What to show'}</span>
            <div className="sh-pair">
              {(['no2', 'pm10'] as const).map((p) => (
                <button key={p} type="button" className={`chip${pollutant === p ? ' is-on' : ''}`} aria-pressed={pollutant === p} onClick={() => setPollutant(p)}>
                  {p === 'no2' ? (de ? 'Abgase (NO₂)' : 'Traffic gas (NO₂)') : (de ? 'Feinstaub (PM10)' : 'Fine dust (PM10)')}
                </button>
              ))}
            </div>
          </div>
          <div className="sh-pick sh-pick--end">
            <span>{de ? '3. Orangen Punkt ziehen, oder' : '3. Drag the orange dot, or'}</span>
            <div className="sh-pair">
              <button type="button" className="chip" onClick={() => setPlaying((on) => !on)}>{playing ? t.pause : t.play}</button>
              <button type="button" className="sh-motion" onClick={() => setStill((v) => !v)}>
                {still ? (de ? 'Bewegung fortsetzen' : 'Resume motion') : (de ? 'Bewegung anhalten' : 'Pause motion')}
              </button>
            </div>
          </div>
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
            ? `Die ${gas}-Vorhersage meines Modells für ${formatDay(forecast.day, lang)}. Ihr Fehler ist ${BETTER[pollutant]} % kleiner als bei einer einfachen Vergleichsmethode.`
            : `My model’s ${gas} forecast for ${formatDay(forecast.day, lang)}. Its error is ${BETTER[pollutant]}% lower than a simple baseline.`}{' '}
          <a href="#how">{t.how}</a>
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
