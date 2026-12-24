'use client';
// The game: draw your own forecast for a recent day, then see the model's and the measured values.
// Mouse, finger or keyboard (arrow keys choose the hour and the value, Enter checks).
import { useCallback, useEffect, useRef, useState } from 'react';
import type { StationDay } from '@/data/days';
import { prefersReducedMotion } from '@/engine';
import { clamp, mix, prepare } from '@/motion/dots';

type Labels = {
  h: string; task: string; draw: string; keys: string; gaps: string; win: string; lose: string; tie: string; result: string;
  you: string; model: string; measured: string; again: string; next: string; unit: string; note: string; plot: string;
};
const PAD = { l: 34, r: 14, t: 12, b: 28 };
const empty = () => Array<number | null>(24).fill(null);

export function BeatModel({ days, labels: t, lang }: { days: (StationDay & { label: string })[]; labels: Labels; lang: string }) {
  const [n, setN] = useState(0);
  const [mine, setMine] = useState<(number | null)[]>(empty);
  const [done, setDone] = useState(false);
  const [hour, setHour] = useState(0); // keyboard cursor
  const [keys, setKeys] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const last = useRef<[number, number] | null>(null);
  const line = useRef<(number | null)[]>(mine);

  const day = days[n];
  const top = Math.max(60, ...day.forecast, ...day.measured.map((v) => v ?? 0)) * 1.1;
  const fmt = (v: number) => v.toFixed(1).replace('.', lang === 'de' ? ',' : '.');
  const known = day.measured.filter((v) => v !== null).length;
  const full = mine.every((v) => v !== null);
  const missing = mine.filter((v) => v === null).length;
  const miss = done ? day.measured.reduce<number>((a, v, i) => (v === null ? a : a + Math.abs(v - (mine[i] ?? 0))), 0) / known : 0;
  const verdict = fmt(miss) === fmt(day.miss) ? t.tie : miss < day.miss ? t.win : t.lose;

  const paint = useCallback((part: number) => {
    if (!canvas.current) return; // a late resize while the page is being left
    const { x: c, w, h } = prepare(canvas.current);
    const base = h - PAD.b;
    const X = (i: number) => PAD.l + (i * (w - PAD.l - PAD.r)) / 23;
    const Y = (v: number) => base - (v / top) * (base - PAD.t);
    c.font = `500 13px ${getComputedStyle(document.body).fontFamily}`;
    c.fillStyle = 'rgb(255 255 255 / 0.9)';
    c.strokeStyle = 'rgb(255 255 255 / 0.22)';
    for (let v = 0; v < top; v += 20) {
      c.beginPath(); c.moveTo(PAD.l, Y(v)); c.lineTo(w, Y(v)); c.stroke();
      c.fillText(String(v), 0, Y(v) + 4);
    }
    c.textAlign = 'center';
    [0, 6, 12, 18, 23].forEach((i) => c.fillText(String(i).padStart(2, '0'), X(i), h - 6));
    c.textAlign = 'left';
    const stroke = (a: (number | null)[], colour: string, width: number, share = 1, dash: number[] = []) => {
      c.save();
      c.beginPath(); c.rect(0, 0, PAD.l + (w - PAD.l) * share, h); c.clip();
      c.setLineDash(dash);
      c.strokeStyle = colour; c.lineWidth = width; c.lineJoin = c.lineCap = 'round';
      c.beginPath();
      a.forEach((v, i) => { if (v !== null) c[i && a[i - 1] !== null ? 'lineTo' : 'moveTo'](X(i), Y(v)); });
      c.stroke();
      c.restore();
    };
    stroke(mine, '#8fd0ff', 5);
    if (keys && !done && mine[hour] !== null) { c.fillStyle = '#ffd25a'; c.beginPath(); c.arc(X(hour), Y(mine[hour]!), 8, 0, 6.29); c.fill(); }
    if (done) {
      stroke(day.forecast, '#ffd25a', 3.5, part, [2, 8]);
      stroke(day.measured, '#fff', 4, part);
    }
  }, [day, done, hour, keys, mine, top]);

  useEffect(() => {
    let frame = 0;
    const start = performance.now();
    const run = () => {
      const part = !done || prefersReducedMotion() ? 1 : clamp((performance.now() - start) / 1500);
      paint(part);
      if (part < 1) frame = requestAnimationFrame(run);
    };
    run();
    const size = new ResizeObserver(() => paint(1));
    if (!done) size.observe(canvas.current!);
    return () => { cancelAnimationFrame(frame); size.disconnect(); };
  }, [paint, done]);

  const reset = (next: number) => { setN(next); line.current = empty(); setMine(line.current); setDone(false); setKeys(false); setHour(0); };

  const drawTo = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const b = e.currentTarget.getBoundingClientRect();
    const i = clamp(Math.round(((e.clientX - b.left - PAD.l) / (b.width - PAD.l - PAD.r)) * 23), 0, 23);
    const v = clamp((b.height - PAD.b - (e.clientY - b.top)) / (b.height - PAD.b - PAD.t)) * top;
    const next = [...line.current];
    const from = last.current;
    if (from && from[0] !== i) { // fast strokes skip hours: fill them in
      const dir = Math.sign(i - from[0]);
      for (let k = from[0]; k !== i; k += dir) next[k] = mix(from[1], v, (k - from[0]) / (i - from[0]));
    }
    next[i] = v;
    last.current = [i, v];
    line.current = next;
    setMine(next);
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (done || !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Enter'].includes(e.key)) return;
    e.preventDefault();
    if (e.key === 'Enter') { if (full) setDone(true); return; }
    const next = line.current.map((v) => v ?? 20);
    if (e.key === 'ArrowLeft') setHour(Math.max(0, hour - 1));
    if (e.key === 'ArrowRight') setHour(Math.min(23, hour + 1));
    if (e.key === 'ArrowUp') next[hour] = Math.min(top, next[hour] + 2);
    if (e.key === 'ArrowDown') next[hour] = Math.max(0, next[hour] - 2);
    setKeys(true);
    line.current = next;
    setMine(next);
  };

  return (
    <div className="game">
      <h2 id="game-h" className="game__h">{t.h}</h2>
      <p className="game__task"><strong>{day.name}, {day.label}.</strong> {t.task}</p>
      <canvas
        ref={canvas} className="game__plot" tabIndex={0} role="slider" aria-label={`${t.plot} ${t.keys}`}
        aria-valuemin={0} aria-valuemax={Math.round(top)} aria-valuenow={Math.round(mine[hour] ?? 0)}
        aria-valuetext={`${String(hour).padStart(2, '0')}:00, ${Math.round(mine[hour] ?? 0)} ${t.unit}`}
        onKeyDown={onKey}
        onPointerDown={(e) => { if (done) return; e.currentTarget.setPointerCapture(e.pointerId); last.current = null; setKeys(false); drawTo(e); }}
        onPointerMove={(e) => { if (!done && e.currentTarget.hasPointerCapture(e.pointerId)) drawTo(e); }}
        onPointerUp={() => { if (!done && line.current.every((v) => v !== null)) setDone(true); }}
      />
      <ul className="game__key" aria-hidden="true"><li className="is-you">{t.you}</li><li className="is-model">{t.model}</li><li className="is-real">{t.measured}</li></ul>
      <div className="game__end">
        <p className="game__say" role="status">
          {done
            ? <><strong>{verdict}</strong> {t.result.replace('{you}', fmt(miss)).replace('{model}', fmt(day.miss))}</>
            : missing === 24 ? t.draw : keys ? t.keys : t.gaps.replace('{n}', String(missing))}
        </p>
        {done && <button type="button" className="btn" onClick={() => reset(n)}><span>{t.again}</span></button>}
        <button type="button" className={`btn${done ? ' btn--fill' : ''}`} onClick={() => reset((n + 1) % days.length)}><span>{t.next}</span></button>
      </div>
      <p className="game__note">{t.note}</p>
    </div>
  );
}
