// Shared by the dot canvases (hero, How it works, the game).
import { prefersReducedMotion } from '@/engine';

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (t: number) => t * t * (3 - 2 * t);

/** The same "random" numbers on every visit. */
export function random(seed: number) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

const STOPS = [[150, 205, 255], [255, 210, 90], [226, 108, 58]]; // clean, middle, dirty (our own colours)
/** NO2 in µg/m³ to a dot colour. */
export function dotColour(v: number) {
  const t = clamp(v / 70) * 2;
  const i = t < 1 ? 0 : 1;
  return `rgb(${STOPS[i].map((c, k) => Math.round(mix(c, STOPS[i + 1][k], t - i))).join(' ')})`;
}

/** Clear the canvas at the right pixel density and return its size in CSS pixels. */
export function prepare(canvas: HTMLCanvasElement, most = 2) {
  const { clientWidth: w, clientHeight: h } = canvas;
  const q = Math.min(devicePixelRatio || 1, most);
  if (canvas.width !== Math.round(w * q) || canvas.height !== Math.round(h * q)) {
    canvas.width = Math.round(w * q);
    canvas.height = Math.round(h * q);
  }
  const x = canvas.getContext('2d')!;
  x.setTransform(q, 0, 0, q, 0, 0);
  x.clearRect(0, 0, w, h);
  return { x, w, h };
}

/** Call draw every frame while the element is on screen. Reduced motion: only on scroll and resize. */
export function whileVisible(el: Element, draw: (ms: number) => void) {
  let frame = 0;
  let on = false;
  const still = prefersReducedMotion();
  const loop = (ms: number) => {
    draw(ms);
    if (on && !still) frame = requestAnimationFrame(loop);
  };
  const once = () => { if (on) draw(0); };
  const io = new IntersectionObserver(([e]) => {
    if (e.isIntersecting === on) return;
    on = e.isIntersecting;
    cancelAnimationFrame(frame);
    if (on) frame = requestAnimationFrame(loop);
  });
  io.observe(el);
  if (still) {
    addEventListener('scroll', once, { passive: true });
    addEventListener('resize', once);
  }
  return () => {
    on = false;
    io.disconnect();
    cancelAnimationFrame(frame);
    removeEventListener('scroll', once);
    removeEventListener('resize', once);
  };
}
