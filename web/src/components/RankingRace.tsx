'use client';
// The race: every place is a row; rows move to their rank and bars grow as the hour advances.
// Positions and bar lengths are tweened by GSAP (transform only). Play advances the hour on the
// GSAP clock. The visual list is hidden from screen readers; a sorted text list replaces it.
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { ease } from '@/engine';
import { BAND_COLORS, BAND_LIMITS, bandOf, type Pollutant } from '@/data/bands';
import { setHaze } from '@/motion/sky';

export type Place = {
  id: string;
  name: string;
  country: string;
  kind: 'own' | 'cams';
  no2: (number | null)[];
  pm10: (number | null)[];
};
type Labels = {
  pollutant: string; hour: string; play: string; pause: string; unit: string; legend: string;
  bands: readonly string[]; scale: string; own: string; cams: string; rankLabel: string;
};

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const fmt = (v: number, lang: string) => v.toFixed(1).replace('.', lang === 'de' ? ',' : '.');

export function RankingRace({ places, labels, lang }: { places: Place[]; labels: Labels; lang: string }) {
  const id = useId();
  const [pollutant, setPollutant] = useState<Pollutant>('no2');
  const [hour, setHour] = useState(() => peakHour(places));
  const [playing, setPlaying] = useState(false);
  const [live, setLive] = useState(false);
  const list = useRef<HTMLOListElement>(null);

  // Rank for this hour: places without a value drop out; cleanest first.
  const ranked = useMemo(
    () =>
      places
        .map((p) => ({ p, v: p[pollutant][hour] }))
        .filter((r): r is { p: Place; v: number } => r.v !== null)
        .sort((a, b) => a.v - b.v),
    [places, pollutant, hour],
  );
  const scaleMax = useMemo(
    () => Math.sqrt(Math.max(...places.flatMap((p) => p[pollutant].filter((v): v is number => v !== null)))),
    [places, pollutant],
  );

  // Rows leave the normal flow once JS runs; before that the server order is a plain readable list.
  useLayoutEffect(() => setLive(true), []);

  useLayoutEffect(() => {
    if (!live || !list.current) return;
    const nodes = new Map<string, HTMLLIElement>();
    list.current.querySelectorAll<HTMLLIElement>('.race__row').forEach((el) => nodes.set(el.dataset.id ?? '', el));
    const h = nodes.values().next().value?.offsetHeight || 48;
    list.current.style.height = `${h * ranked.length}px`;
    const dur = reduced() ? 0 : 0.8;
    ranked.forEach(({ p, v }, i) => {
      const row = nodes.get(p.id);
      if (!row) return;
      gsap.to(row, { y: i * h, duration: dur, ease: ease.out, overwrite: 'auto' });
      gsap.to(row.querySelector('.race__bar'), {
        scaleX: Math.max(0.01, Math.sqrt(v) / scaleMax), duration: dur, ease: ease.out, overwrite: 'auto',
      });
    });
  }, [live, ranked, scaleMax]);

  // The sky follows the whole ranking: how hazy is the average place at this hour?
  useEffect(() => {
    const mean = ranked.reduce((a, r) => a + r.v, 0) / (ranked.length || 1);
    setHaze(Math.min(1, mean / BAND_LIMITS[pollutant][2]));
  }, [ranked, pollutant]);

  const step = useCallback(() => setHour((h) => (h + 1) % 24), []);
  useEffect(() => {
    if (!playing) return;
    const call = gsap.delayedCall(1.3, function tick() { step(); call.restart(true); });
    return () => { call.kill(); };
  }, [playing, step]);

  const hh = String(hour).padStart(2, '0');
  return (
    <div className="race">
      <div className="race__controls">
        <fieldset className="field field--toggle">
          <legend className="field__label">{labels.pollutant}</legend>
          {(['no2', 'pm10'] as const).map((p) => (
            <label key={p} className={pollutant === p ? 'is-on' : undefined}>
              <input type="radio" name={`${id}-p`} value={p} checked={pollutant === p} onChange={() => setPollutant(p)} />
              {p === 'no2' ? 'NO2' : 'PM10'}
            </label>
          ))}
        </fieldset>

        <button type="button" className="race__play roll" data-text={playing ? labels.pause : labels.play} onClick={() => setPlaying((v) => !v)} aria-pressed={playing}>
          <span>{playing ? labels.pause : labels.play}</span>
        </button>

        <div className="hours race__hours">
          <label htmlFor={`${id}-hour`} className="field__label">
            {labels.hour} <output htmlFor={`${id}-hour`} className="hours__now">{hh}:00</output>
          </label>
          <input
            id={`${id}-hour`} className="hours__range" type="range" min={0} max={23} step={1} value={hour}
            onChange={(e) => { setPlaying(false); setHour(Number(e.target.value)); }}
            style={{ '--p': hour / 23 } as React.CSSProperties}
          />
        </div>
      </div>

      <ol className={`race__rows${live ? ' is-live' : ''}`} ref={list} aria-hidden="true">
        {ranked.map(({ p, v }, i) => (
          <li key={p.id} className="race__row" data-id={p.id}>
            <span className="race__rank">{i + 1}</span>
            <span className="race__name" title={p.name}>
              {p.name} <small>{p.country}<span className="race__kind"> · {p.kind === 'own' ? labels.own : labels.cams}</span></small>
            </span>
            <span className="race__track">
              <span className="race__bar" style={{ background: BAND_COLORS[bandOf(pollutant, v)], width: `${Math.max(1, (Math.sqrt(v) / scaleMax) * 100)}%` }} />
            </span>
            <span className="race__val">{fmt(v, lang)}</span>
          </li>
        ))}
      </ol>

      <div className="sr-only" aria-live="off">
        <h2>{labels.rankLabel} {hh}:00, {pollutant === 'no2' ? 'NO2' : 'PM10'} ({labels.unit})</h2>
        <ol>
          {ranked.map(({ p, v }) => (<li key={p.id}>{p.name}, {p.country}: {fmt(v, lang)}</li>))}
        </ol>
      </div>

      <div className="race__legend">
        <p className="race__legend-title">{labels.legend}</p>
        <ul>
          {labels.bands.map((b, i) => (
            <li key={b}><i style={{ background: BAND_COLORS[i] }} />{b} <small>{legendRange(pollutant, i)}</small></li>
          ))}
        </ul>
        <p className="race__note">{labels.scale}</p>
      </div>
    </div>
  );
}

const legendRange = (p: Pollutant, i: number) => {
  const limits = BAND_LIMITS[p];
  const lo = i === 0 ? 0 : limits[i - 1];
  return limits[i] === Infinity ? `> ${lo}` : `${lo === 0 ? 0 : lo + 1}–${limits[i]}`;
};

// First frame = strongest: open at the hour where the average NO2 is highest.
function peakHour(places: Place[]) {
  let best = { h: 0, v: -1 };
  for (let h = 0; h < 24; h++) {
    const vals = places.map((p) => p.no2[h]).filter((v): v is number => v !== null);
    const m = vals.reduce((a, b) => a + b, 0) / (vals.length || 1);
    if (m > best.v) best = { h, v: m };
  }
  return best.h;
}
