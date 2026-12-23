'use client';
// The check: for a recent day, the model's forecast (sun colour, dashed) against what the station measured
// (white). The sun on the hour slider reads both values. Everything is plain SVG + HTML, no canvas: it is
// only 2 lines. A hidden table repeats all 24 hours for screen readers.
import { useEffect, useId, useMemo, useState } from 'react';
import { setHaze } from '@/motion/sky';

type Pollutant = 'no2' | 'pm10';
type Series = { forecast: (number | null)[]; measured: (number | null)[] };
export type CheckDay = { day: string; stations: ({ code: string; name: string } & Record<Pollutant, Series>)[] };
type Labels = {
  day: string; station: string; pollutant: string; hour: string; unit: string; forecast: string; measured: string; off: string;
  noData: string; noStationData: string; thisStation: string; allStations: string; sevenDays: string; testPeriod: string;
  better: string; worse: string; tableCaption: string; note: string;
};

const fmt = (v: number, lang: string) => v.toFixed(1).replace('.', lang === 'de' ? ',' : '.');
const nums = (a: (number | null)[]) => a.filter((v): v is number => v !== null);

// Mean absolute miss over every hour where both values exist.
function mae(pairs: Series[]) {
  let sum = 0, n = 0;
  for (const s of pairs) s.forecast.forEach((f, h) => {
    const m = s.measured[h];
    if (f !== null && m !== null) { sum += Math.abs(f - m); n++; }
  });
  return n ? sum / n : null;
}

export function CheckChart({ days, labels, lang, testMae }: { days: CheckDay[]; labels: Labels; lang: string; testMae: Record<Pollutant, number> }) {
  const id = useId();
  const [dayIdx, setDayIdx] = useState(days.length - 1);
  const [station, setStation] = useState(0);
  const [pollutant, setPollutant] = useState<Pollutant>('no2');
  const [hour, setHour] = useState(() => peakHour(days[days.length - 1]));

  const day = days[dayIdx];
  const st = day.stations[station];
  const s = st[pollutant];

  const stats = useMemo(() => ({
    station: mae([s]),
    allStations: mae(day.stations.map((x) => x[pollutant])),
    sevenDays: mae(days.flatMap((d) => d.stations.map((x) => x[pollutant]))),
  }), [s, day, days, pollutant]);

  const max = Math.max(1, ...nums(s.forecast), ...nums(s.measured)) * 1.1;
  const y = (v: number) => 8 + 84 * (1 - v / max);
  const line = (a: (number | null)[]) => {
    let d = '', pen = false;
    a.forEach((v, h) => { if (v === null) { pen = false; return; } d += `${pen ? 'L' : 'M'}${h} ${y(v).toFixed(2)}`; pen = true; });
    return d;
  };
  // The miss itself: a filled band between the two lines wherever both exist.
  const gap = s.forecast.reduce((d, f, h) => {
    const m = s.measured[h], f2 = s.forecast[h + 1], m2 = s.measured[h + 1];
    if (f === null || m === null || f2 == null || m2 == null) return d;
    return d + `M${h} ${y(f).toFixed(2)}L${h + 1} ${y(f2).toFixed(2)}L${h + 1} ${y(m2).toFixed(2)}L${h} ${y(m).toFixed(2)}Z`;
  }, '');

  const f = s.forecast[hour], m = s.measured[hour];
  const miss = f !== null && m !== null ? Math.abs(f - m) : null;

  // The sky follows the measured value (or the forecast, if nothing was measured), against the day's highest.
  const dayMax = useMemo(
    () => Math.max(1, ...day.stations.flatMap((x) => [...nums(x[pollutant].measured), ...nums(x[pollutant].forecast)])),
    [day, pollutant],
  );
  useEffect(() => { setHaze((m ?? f ?? 0) / dayMax); }, [m, f, dayMax]);

  const hh = String(hour).padStart(2, '0');
  const noPm = pollutant === 'pm10' && nums(s.measured).length === 0;
  const verdict = stats.allStations === null ? null : stats.allStations < testMae[pollutant] ? labels.better : labels.worse;
  const dayLabel = (iso: string) =>
    new Date(`${iso}T12:00:00Z`).toLocaleDateString(lang === 'de' ? 'de-DE' : 'en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
  const label = pollutant === 'no2' ? 'NO2' : 'PM10';

  return (
    <div className="check">
      <div className="check__controls">
        <label className="field">
          <span className="field__label">{labels.day}</span>
          <select value={dayIdx} onChange={(e) => setDayIdx(Number(e.target.value))}>
            {days.map((d, i) => <option key={d.day} value={i}>{dayLabel(d.day)}</option>)}
          </select>
        </label>
        <label className="field">
          <span className="field__label">{labels.station}</span>
          <select value={station} onChange={(e) => setStation(Number(e.target.value))}>
            {day.stations.map((x, i) => <option key={x.code} value={i}>{x.name}</option>)}
          </select>
        </label>
        <fieldset className="field field--toggle">
          <legend className="field__label">{labels.pollutant}</legend>
          {(['no2', 'pm10'] as const).map((p) => (
            <label key={p} className={pollutant === p ? 'is-on' : undefined}>
              <input type="radio" name={`${id}-p`} value={p} checked={pollutant === p} onChange={() => setPollutant(p)} />
              {p === 'no2' ? 'NO2' : 'PM10'}
            </label>
          ))}
        </fieldset>
      </div>

      <div className="check__chartwrap">
        <p className="check__ymax" aria-hidden="true">{Math.round(max)} {labels.unit}</p>
        <div className="check__chart" aria-hidden="true">
          <svg viewBox="0 0 23 100" preserveAspectRatio="none">
            <line x1="0" x2="23" y1="92" y2="92" className="curve__base" />
            <path d={gap} className="check__gap" />
            <path d={line(s.forecast)} className="check__forecast" />
            <path d={line(s.measured)} className="check__measured" />
          </svg>
          {m !== null && <span className="check__dot check__dot--m" style={{ left: `${(hour / 23) * 100}%`, top: `${y(m)}%` }} />}
          {f !== null && <span className="check__dot check__dot--f" style={{ left: `${(hour / 23) * 100}%`, top: `${y(f)}%` }} />}
          <span className="curve__ticks"><span>00</span><span>06</span><span>12</span><span>18</span><span>23</span></span>
        </div>
      </div>

      <ul className="check__key" aria-hidden="true">
        <li><i className="check__swatch check__swatch--m" />{labels.measured}</li>
        <li><i className="check__swatch check__swatch--f" />{labels.forecast}</li>
      </ul>

      <div className="hours check__hours">
        <label htmlFor={`${id}-hour`} className="field__label">
          {labels.hour} <output htmlFor={`${id}-hour`} className="hours__now">{hh}:00</output>
        </label>
        <input
          id={`${id}-hour`} className="hours__range" type="range" min={0} max={23} step={1} value={hour}
          onChange={(e) => setHour(Number(e.target.value))}
          aria-valuetext={`${hh}:00, ${labels.forecast} ${f ?? '–'}, ${labels.measured} ${m ?? '–'} ${labels.unit}`}
          style={{ '--p': hour / 23 } as React.CSSProperties}
        />
      </div>

      <div className="check__read">
        <dl>
          <div><dt>{labels.measured}</dt><dd>{m === null ? '–' : fmt(m, lang)}</dd></div>
          <div><dt>{labels.forecast}</dt><dd>{f === null ? '–' : fmt(f, lang)}</dd></div>
          <div><dt>{labels.off}</dt><dd>{miss === null ? '–' : fmt(miss, lang)}</dd></div>
        </dl>
        <p className="check__unit">{labels.unit} {label}</p>
      </div>
      {noPm ? <p className="hero__note">{labels.noStationData}</p> : m === null && <p className="hero__note">{labels.noData}</p>}

      <dl className="check__stats">
        <div><dt>{labels.thisStation}</dt><dd>{stats.station === null ? '–' : fmt(stats.station, lang)}</dd></div>
        <div><dt>{labels.allStations}</dt><dd>{stats.allStations === null ? '–' : fmt(stats.allStations, lang)}</dd></div>
        <div><dt>{labels.sevenDays}</dt><dd>{stats.sevenDays === null ? '–' : fmt(stats.sevenDays, lang)}</dd></div>
        <div><dt>{labels.testPeriod}</dt><dd>{fmt(testMae[pollutant], lang)}</dd></div>
      </dl>
      {verdict && <p className="check__verdict">{verdict.replace('{x}', fmt(testMae[pollutant], lang))}</p>}
      <p className="race__source">{labels.note}</p>

      {/* A table ignores the 1 px width of .sr-only and widens the page on phones: keep it inside a div. */}
      <div className="sr-only">
        <table>
          <caption>{st.name}, {dayLabel(day.day)}, {label} ({labels.unit}): {labels.tableCaption}</caption>
          <thead><tr><th>{labels.hour}</th><th>{labels.forecast}</th><th>{labels.measured}</th></tr></thead>
          <tbody>
            {s.forecast.map((v, h) => (
              <tr key={h}><td>{String(h).padStart(2, '0')}:00</td><td>{v ?? '–'}</td><td>{s.measured[h] ?? '–'}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// First frame = strongest: open at the hour with the highest measured NO2 across stations on the newest day.
function peakHour(d: CheckDay) {
  let best = { h: 0, v: -1 };
  for (let h = 0; h < 24; h++) {
    const vals = d.stations.map((x) => x.no2.measured[h]).filter((v): v is number => v !== null);
    const mean = vals.reduce((a, b) => a + b, 0) / (vals.length || 1);
    if (mean > best.v) best = { h, v: mean };
  }
  return best.h;
}
