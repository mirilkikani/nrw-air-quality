'use client';
// The air in the hero, made visible: one dark dot per 0.1 µg in a cubic metre. More pollution, more dots.
// Dark on purpose: white text on top only gains contrast; soft, so small text stays easy to read. The pointer blows them away like wind.
import { useEffect, useRef } from 'react';
import { prefersReducedMotion } from '@/engine';
import { prepare, random, whileVisible } from '@/motion/dots';

type Dot = { x: number; y: number; a: number; s: number; r: number; dx: number; dy: number; o: number };

export function AirDots({ count, max }: { count: number; max: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const target = useRef(count);
  const redraw = useRef<(() => void) | null>(null);

  useEffect(() => {
    target.current = count;
    redraw.current?.();
  }, [count]);

  useEffect(() => {
    const canvas = ref.current!;
    const host = canvas.parentElement!;
    const still = prefersReducedMotion();
    const rnd = random(7);
    const dots: Dot[] = Array.from({ length: max }, () => (
      { x: rnd(), y: rnd(), a: rnd() * 6.28, s: 0.5 + rnd(), r: 1.6 + rnd() ** 3 * 9, // many small ones, a few big ones: depth
        dx: 0, dy: 0, o: 0 }
    ));
    const mouse = { x: -999, y: -999 };

    const draw = () => {
      const { x: c, w, h } = prepare(canvas);
      const reach = w < 700 ? 90 : 190;
      const scale = w < 700 ? 0.65 : 1;
      c.fillStyle = 'rgb(16 15 13 / 0.34)';
      c.beginPath();
      dots.forEach((d, i) => {
        const on = i < target.current ? 1 : 0;
        if (still) d.o = on;
        else {
          d.o += (on - d.o) * 0.08;
          d.a += 0.012 * d.s;
          d.x = (d.x + 0.00008 * d.r + 0.0002 * d.s) % 1; // the west wind, like the clouds
        }
        if (d.o < 0.03) return;
        const px = d.x * w + d.dx;
        const py = d.y * h + d.dy + Math.sin(d.a) * 10;
        const ex = px - mouse.x, ey = py - mouse.y;
        const dist = Math.hypot(ex, ey) || 1;
        if (dist < reach) {
          const f = (reach - dist) * 0.09;
          d.dx += (ex / dist) * f;
          d.dy += (ey / dist) * f;
        }
        d.dx *= 0.965;
        d.dy *= 0.965;
        const r = d.r * d.o * scale;
        c.moveTo(px + r, py);
        c.arc(px, py, r, 0, 6.29);
      });
      c.fill();
    };
    if (still) redraw.current = draw;

    const move = (e: PointerEvent) => {
      const b = canvas.getBoundingClientRect();
      mouse.x = e.clientX - b.left;
      mouse.y = e.clientY - b.top;
    };
    const gone = () => { mouse.x = -999; };
    if (!still) {
      host.addEventListener('pointermove', move, { passive: true });
      host.addEventListener('pointerleave', gone);
      host.addEventListener('pointercancel', gone);
    }
    const stop = whileVisible(canvas, draw);
    return () => {
      stop();
      redraw.current = null;
      host.removeEventListener('pointermove', move);
      host.removeEventListener('pointerleave', gone);
      host.removeEventListener('pointercancel', gone);
    };
  }, [max]);

  return <canvas ref={ref} className="airdots" aria-hidden="true" />;
}
