'use client';
// How the project works, told by 640 dots. Each dot is one real hour at one station (story.json).
// The scroll position alone decides where every dot is: stations, table, pattern, forecast, check.
// So scrolling back runs the story backwards. Reduced motion: the dots jump from picture to picture.
import { useEffect, useRef, useState } from 'react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import story from '@/data/story.json';
import type { StationDay } from '@/data/days';
import { prefersReducedMotion } from '@/engine';
import { usePage } from '@/engine/next';
import { clamp, dotColour, mix, prepare, random, smooth, whileVisible } from '@/motion/dots';
import { setHaze } from '@/motion/sky';

export type Step = { h: string; b: string; tech: string };
type Labels = { dirty: string; calm: string; windy: string };
type Dot = { s: number; v: number | null; wind: number; i: number; angle: number; far: number; late: number; slot: [number, number, number, number] | null; own: string; later: string };

const STEPS = 5;
const END = STEPS - 0.4; // the last picture stays a little

function makeDots(day: StationDay): Dot[] {
  const rnd = random(7);
  const unit = day.forecast.reduce((a, b) => a + b, 0) / 600; // about 600 dots build the 24 columns
  const slots = day.forecast.flatMap((v, h) => {
    const n = Math.max(1, Math.round(v / unit));
    return Array.from({ length: n }, (_, k) => [h, k, n, v] as [number, number, number, number]);
  });
  let next = 0;
  return story.dots.map(([s, v, wind], i) => {
    const slot = v === null ? null : slots[next++] ?? null;
    return {
      s: s as number, v, wind: wind as number, i, slot,
      angle: rnd() * 6.28, far: Math.sqrt(rnd()), late: rnd(),
      own: dotColour(v ?? 0), later: dotColour(slot ? slot[3] : v ?? 0), // colours once, not 640 times per frame
    };
  });
}

export function HowItWorks({ heading, steps, labels, day, dayLabel }: {
  heading: string; steps: readonly Step[]; labels: Labels; day: StationDay; dayLabel: string;
}) {
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [step, setStep] = useState(0);

  // A clear sky behind the story; the visitor's own sky comes back on the way up.
  usePage(() => {
    let before = 0.35;
    ScrollTrigger.create({
      trigger: root.current,
      start: 'top 60%',
      onEnter: () => {
        before = Number(getComputedStyle(document.documentElement).getPropertyValue('--haze')) || 0;
        setHaze(0);
      },
      onLeaveBack: () => setHaze(before),
    });
  });

  useEffect(() => {
    const el = root.current!;
    const cv = canvas.current!;
    const still = prefersReducedMotion();
    const dots = makeDots(day);
    const font = getComputedStyle(document.body).fontFamily;
    const lon = story.stations.map((s) => s[0]), lat = story.stations.map((s) => s[1]);
    const lon0 = Math.min(...lon), lon1 = Math.max(...lon), lat0 = Math.min(...lat), lat1 = Math.max(...lat);
    const top = Math.max(...day.forecast, ...day.measured.map((v) => v ?? 0)) * 1.08;
    let shown = 0;

    const draw = (ms: number) => {
      const box = el.getBoundingClientRect();
      let p = clamp(-box.top / Math.max(1, box.height - innerHeight)) * END;
      const now = Math.min(STEPS - 1, Math.floor(p + 0.35));
      if (now !== shown) { shown = now; setStep(now); }
      if (still) p = now === STEPS - 1 ? END : now;

      const { x: c, w, h } = prepare(cv, innerWidth < 768 ? 1.5 : 2);
      const phone = w < 768;
      const L = phone ? 20 : w * 0.42, R = w - (phone ? 20 : 48);
      const T = h * (phone ? 0.17 : 0.16), B = h * (phone ? 0.56 : 0.86);
      const W = R - L, H = B - T;
      const cols = 32, rows = Math.ceil(dots.length / cols);
      const place = (s: number) => [
        L + W * 0.1 + ((lon[s] - lon0) / (lon1 - lon0)) * W * 0.8,
        B - H * 0.1 - ((lat[s] - lat0) / (lat1 - lat0)) * H * 0.8,
      ];
      const cell = (d: Dot) => [L + ((d.i % cols) + 0.5) * (W / cols), T + (Math.floor(d.i / cols) + 0.5) * (H / rows)];

      // Position (and visibility) of a dot in picture k.
      const at = (d: Dot, k: number): [number, number, number] => {
        if (k === 0) {
          const [cx, cy] = place(d.s);
          const r = (phone ? 24 : 46) * d.far;
          const a = d.angle + ms * 0.00025 * (1.2 - d.far);
          return [cx + Math.cos(a) * r, cy + Math.sin(a) * r, 1];
        }
        const [gx, gy] = cell(d);
        if (k === 1) return [gx, gy, 1];
        if (d.v === null) return [gx, h + 60, 0]; // no value: falls out of the table
        if (k === 2) return [L + clamp(d.wind / 45) * W, B - clamp(d.v / 100) * H, 1];
        if (!d.slot) return [L + W / 2, h + 40, 0];
        const [hour, n, of, v] = d.slot;
        return [L + ((hour + 0.5) * W) / 24, B - ((n + 0.5) / of) * (v / top) * H, 1];
      };

      const guide = (alpha: number, paint: () => void) => {
        if (alpha <= 0) return;
        c.globalAlpha = Math.min(1, alpha);
        c.strokeStyle = 'rgb(255 255 255 / 0.45)';
        c.fillStyle = '#fff';
        c.lineWidth = 1;
        c.font = `600 13px ${font}`;
        paint();
        c.globalAlpha = 1;
        c.textAlign = 'left';
      };
      guide(1 - Math.abs(p - 2) * 2.4, () => {
        c.beginPath(); c.moveTo(L, T - 14); c.lineTo(L, B); c.lineTo(R, B); c.stroke();
        c.fillText(labels.dirty, L + 8, T - 6);
        c.fillText(labels.calm, L, B + 20);
        c.textAlign = 'right';
        c.fillText(labels.windy, R, B + 20);
      });
      guide((p - 2.6) * 2.5, () => {
        c.beginPath(); c.moveTo(L, B); c.lineTo(R, B); c.stroke();
        [0, 6, 12, 18, 23].forEach((q) => {
          c.textAlign = q === 0 ? 'left' : q === 23 ? 'right' : 'center';
          c.fillText(`${String(q).padStart(2, '0')}:00`, q === 0 ? L : q === 23 ? R : L + ((q + 0.5) * W) / 24, B + 20);
        });
        c.textAlign = 'left';
        c.fillText(dayLabel, L, T - 12);
      });

      const k = Math.min(3, Math.floor(p));
      const f = p - k;
      const size = phone ? 2.4 : 3.6;
      for (const d of dots) {
        const u = smooth(clamp((f - d.late * 0.3) / 0.5));
        const a = at(d, k);
        const b = k === 3 || u === 0 ? a : at(d, k + 1);
        const seen = mix(a[2], b[2], u);
        if (seen < 0.02) continue;
        const bend = Math.sin(u * Math.PI) * (d.late - 0.5) * 120;
        c.globalAlpha = seen;
        c.beginPath();
        c.arc(mix(a[0], b[0], u) + bend, mix(a[1], b[1], u) - Math.abs(bend) / 2, size, 0, 6.29);
        if (d.v === null) {
          c.strokeStyle = '#fff';
          c.lineWidth = 1.5;
          c.stroke();
        } else {
          c.fillStyle = k === 3 || (k === 2 && u > 0.5) ? d.later : d.own;
          c.fill();
        }
      }
      c.globalAlpha = 1;

      const drawn = clamp((p - 3.45) / 0.8);
      if (drawn > 0) {
        c.save();
        c.beginPath();
        c.rect(0, 0, L + W * drawn, h);
        c.clip();
        c.strokeStyle = '#fff';
        c.lineWidth = 3.5;
        c.lineJoin = 'round';
        c.beginPath();
        let pen = false;
        day.measured.forEach((v, i) => {
          if (v === null) { pen = false; return; }
          c[pen ? 'lineTo' : 'moveTo'](L + ((i + 0.5) * W) / 24, B - (v / top) * H);
          pen = true;
        });
        c.stroke();
        c.restore();
      }
    };
    return whileVisible(el, draw);
  }, [day, dayLabel, labels]);

  return (
    <section className="how" id="how" ref={root} aria-labelledby="how-h">
      <div className="how__stage">
        <canvas ref={canvas} className="how__canvas" aria-hidden="true" />
        <h2 id="how-h" className="how__heading">{heading}</h2>
        <div className="how__bars" aria-hidden="true">{steps.map((s, i) => <i key={s.h} className={i <= step ? 'is-on' : undefined} />)}</div>
        <ol className="how__steps">
          {steps.map((s, i) => (
            <li key={s.h} className={i === step ? 'is-on' : undefined}>
              <h3>{i + 1}. {s.h}</h3>
              <p>{s.b}</p>
              <p className="how__tech">{s.tech}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
