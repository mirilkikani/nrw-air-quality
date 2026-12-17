'use client';
// Sticky sky diary: one cell per week and pollutant, drawn on ONE canvas (310 DOM cells with
// opacity transitions froze a throttled phone). The chapter in view lights its weeks and moves
// the sky (haze) to the chapter's own level. Triggers and tweens run on the engine clock.
import { Children, useCallback, useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ease } from '@/engine';
import { usePage } from '@/engine/next';
import { setHaze } from '@/motion/sky';

export type DiaryChapter = { haze: number; lit: number[] | null };
type Props = {
  weeks: { no2: number; pm10: number }[];
  marks: { year: number; week: number }[];
  chapters: DiaryChapter[];
  label: string;
  heads: { no2: string; pm10: string };
  children: React.ReactNode;
};

const CLEAR = [0xbc, 0xd6, 0xf7];
const SMOG = [0x2a, 0x25, 0x1f];
const DIM = 0.22;
const GAP = 3;
const color = (h: number, a: number) => {
  const c = CLEAR.map((v, i) => Math.round(v + (SMOG[i] - v) * h));
  return `rgba(${c[0]},${c[1]},${c[2]},${a.toFixed(3)})`;
};

export function HistoryStory({ weeks, marks, chapters, label, heads, children }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  // Alpha of every week: from → to, eased by t.
  const fade = useRef({ from: new Float32Array(weeks.length).fill(1), to: new Float32Array(weeks.length).fill(1), t: 1 });

  const draw = useCallback(() => {
    const cv = canvas.current;
    const ctx = cv?.getContext('2d');
    if (!cv || !ctx) return;
    const { width: W, height: H } = cv;
    const dpr = W / cv.clientWidth || 1;
    const gap = GAP * dpr;
    const wide = W > H; // phone strip: weeks run left to right, two rows
    const n = weeks.length;
    const f = fade.current;
    ctx.clearRect(0, 0, W, H);
    for (let i = 0; i < n; i++) {
      const a = f.from[i] + (f.to[i] - f.from[i]) * f.t;
      (['no2', 'pm10'] as const).forEach((k, j) => {
        ctx.fillStyle = color(weeks[i][k], a);
        if (wide) {
          const cw = W / n;
          const ch = (H - gap) / 2;
          ctx.fillRect(i * cw, j * (ch + gap), Math.ceil(cw), ch);
        } else {
          const ch = H / n;
          const cw = (W - gap) / 2;
          ctx.fillRect(j * (cw + gap), i * ch, cw, Math.ceil(ch));
        }
      });
    }
  }, [weeks]);

  useEffect(() => {
    const cv = canvas.current;
    if (!cv) return;
    const fit = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      cv.width = Math.round(cv.clientWidth * dpr);
      cv.height = Math.round(cv.clientHeight * dpr);
      draw();
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(cv);
    return () => ro.disconnect();
  }, [draw]);

  const light = useCallback((i: number) => {
    const f = fade.current;
    const lit = chapters[i].lit;
    const set = lit ? new Set(lit) : null;
    for (let w = 0; w < weeks.length; w++) {
      f.from[w] = f.from[w] + (f.to[w] - f.from[w]) * f.t;
      f.to[w] = set && !set.has(w) ? DIM : 1;
    }
    f.t = 0;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    gsap.to(f, { t: 1, duration: still ? 0 : 0.7, ease: ease.out, overwrite: true, onUpdate: draw });
    if (still) { f.t = 1; draw(); }
  }, [chapters, weeks.length, draw]);

  usePage(() => {
    const items = root.current?.querySelectorAll<HTMLElement>('[data-chapter]');
    items?.forEach((el, i) => {
      ScrollTrigger.create({
        trigger: el,
        start: 'top 55%',
        end: 'bottom 55%',
        onToggle: (self) => {
          if (!self.isActive) return;
          light(i);
          setHaze(chapters[i].haze);
        },
      });
    });
  });

  return (
    <section className="story" ref={root}>
      <div className="diary">
        <div className="diary__heads" aria-hidden="true"><span>{heads.no2}</span><span>{heads.pm10}</span></div>
        <div className="diary__body">
          <ul className="diary__years" aria-hidden="true">
            {marks.map((m) => (
              <li key={m.year} style={{ '--at': m.week / weeks.length } as React.CSSProperties}>{m.year}</li>
            ))}
          </ul>
          <canvas ref={canvas} className="diary__grid" role="img" aria-label={label} />
        </div>
      </div>
      <div className="chapters">{Children.toArray(children)}</div>
    </section>
  );
}
