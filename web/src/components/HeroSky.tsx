'use client';
// The hero as the sky it describes: daylight follows the chosen hour, haze follows the forecast,
// and the big number is solid type that gives off more smoke in dirtier hours. The page opens as
// night, then the sun burns through. Without WebGL the plain number and a plain sky are shown.
import { useEffect, useRef } from 'react';
import { program, SKY, SMOKE } from '@/motion/heroGl';

type Props = { day: string; hour: number; haze: number; widest: string; paused: boolean; onSlow: () => void };

// Sunrise and sunset in Essen as German clock hours (8.6 = 08:36), so the sky fits the season.
export function sunTimes(day: string) {
  const rad = Math.PI / 180;
  const noonUtc = new Date(day + 'T12:00:00Z');
  const dayOfYear = (noonUtc.getTime() - Date.UTC(noonUtc.getUTCFullYear(), 0, 0)) / 864e5;
  const b = (360 / 365) * (dayOfYear - 81) * rad;
  const eot = 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b); // minutes
  const tilt = 23.45 * Math.sin(b) * rad;
  const lat = 51.45 * rad;
  const half = Math.acos((Math.sin(-0.833 * rad) - Math.sin(lat) * Math.sin(tilt)) / (Math.cos(lat) * Math.cos(tilt))) / rad / 15;
  const clock = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Berlin', hour: '2-digit', hour12: false }).format(noonUtc));
  const noon = clock - eot / 60 - 7.01 / 15;
  return { rise: noon - half, set: noon + half };
}

const smooth = (a: number, b: number, x: number) => {
  const p = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return p * p * (3 - 2 * p);
};
const bump = (x: number, c: number, w: number) => Math.exp(-(((x - c) / w) ** 2));

export function HeroSky(props: Props) {
  const wrap = useRef<HTMLDivElement>(null);
  const live = useRef(props);
  const refresh = useRef<() => void>(() => {});
  const stopped = useRef(false);

  useEffect(() => { live.current = props; refresh.current(); });
  useEffect(() => { stopped.current = props.paused; refresh.current(); }, [props.paused]);

  useEffect(() => {
    const host = wrap.current!;
    const hero = host.parentElement!;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const skyCanvas = host.querySelector<HTMLCanvasElement>('.herosky__sky')!;
    const smokeCanvas = host.querySelector<HTMLCanvasElement>('.herosky__smoke')!;
    const night = host.querySelector<HTMLElement>('.herosky__night')!;
    let sky = program(skyCanvas, SKY, ['r', 's', 't', 'day', 'dusk', 'haze']);
    let smoke = program(smokeCanvas, SMOKE, ['A', 'B', 'r', 'm', 'box', 't', 'k', 'haze', 'px', 'push']);
    const still = () => calm || stopped.current;
    const mouse = { x: -9e3, y: -9e3, on: 0 };
    const now = { day: 0.3, dusk: 1, haze: live.current.haze };
    const sun = [0.7, 0.2];
    let W = 0, H = 0, box = [0, 0, 1, 1], fade = 1, shown = '', text = '';
    let sharp = Math.min(devicePixelRatio || 1, 2);

    const num = () => hero.querySelector<HTMLElement>('.hero__num');

    // Picture of the number for the shader. It has room around it, so the smoke is not cut off.
    function picture(value: string) {
      const c = document.createElement('canvas');
      c.width = 2048;
      c.height = 1024;
      const el = num();
      if (!value || !el) return c;
      const g = c.getContext('2d')!;
      const w = box[2] / 1.2, h = box[3] / 1.4;
      g.scale(2048 / box[2], 1024 / box[3]);
      const family = getComputedStyle(el).fontFamily;
      const font = (px: number) => (g.font = `700 ${px}px ${family}`);
      font(100);
      // one size for the whole day, so the number does not jump
      const widest = g.measureText(live.current.widest).width;
      font(Math.min(h * 1.12, ((w * 0.98) / widest) * 100));
      const m = g.measureText(value);
      g.fillText(value, w * 0.1 + (w * 0.98 - m.width) * (W < 900 ? 0.5 : 0.6), h * 0.7 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
      return c;
    }
    function load(unit: number, value: string) {
      const gl = smoke!.gl;
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture(value));
      gl.generateMipmap(gl.TEXTURE_2D);
    }
    function place() {
      const stage = hero.querySelector('.sh-stage');
      const say = hero.querySelector('.sh-say');
      if (!stage || !say) return;
      const h = hero.getBoundingClientRect();
      const st = stage.getBoundingClientRect();
      const room = say.getBoundingClientRect().top - st.top - 16;
      box = [st.left - h.left - st.width * 0.1, st.top - h.top - room * 0.2, st.width * 1.2, room * 1.4];
    }
    function setNumber() {
      const el = num();
      if (!smoke || !el || !W) return;
      const value = el.textContent || '';
      const key = `${value} ${live.current.widest} ${W} ${H}`;
      if (key === shown) return;
      place();
      load(0, text || value);
      load(1, value);
      fade = still() || value === text ? 1 : 0;
      text = value;
      shown = key;
      sizeSmoke();
    }
    function sizeSmoke() {
      smokeCanvas.width = Math.round(W * sharp);
      smokeCanvas.height = Math.round(H * sharp);
      if (!smoke) return;
      smoke.gl.viewport(0, 0, smokeCanvas.width, smokeCanvas.height);
      const x = box[0] - box[3] * 0.1;
      const top = box[1] - box[3] * 0.3;
      smoke.gl.scissor(
        Math.max(0, Math.round(x * sharp)),
        Math.max(0, Math.round((H - box[1] - box[3] * 1.1) * sharp)),
        Math.round((box[2] + box[3] * 0.9) * sharp),
        Math.round((box[1] + box[3] * 1.1 - Math.max(0, top)) * sharp),
      );
    }
    if (smoke) {
      const { gl, u } = smoke;
      for (const unit of [0, 1]) {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      }
      gl.uniform1i(u.A, 0);
      gl.uniform1i(u.B, 1);
      gl.enable(gl.SCISSOR_TEST);
      hero.classList.add('smoking');
    }
    const lost = () => { smoke = null; hero.classList.remove('smoking'); };
    smokeCanvas.addEventListener('webglcontextlost', lost);
    if (!sky) skyCanvas.hidden = true;

    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const b = hero.getBoundingClientRect();
      mouse.x = e.clientX - b.left;
      mouse.y = e.clientY - b.top;
      mouse.on = 1;
    };
    const leave = () => (mouse.on = 0);
    hero.addEventListener('pointermove', move);
    hero.addEventListener('pointerleave', leave);

    let raf = 0, seen = true, clock = 0, last = 0, slow = 0;
    function draw(dt: number) {
      const { day, hour, haze } = live.current;
      const { rise, set } = sunTimes(day);
      const goal = {
        day: smooth(rise - 1.2, rise + 1.4, hour) * (1 - smooth(set - 2, set + 1.1, hour)),
        dusk: Math.max(bump(hour, rise - 0.2, 1.1), bump(hour, set - 0.2, 1.2)),
        haze,
      };
      const ease = (perSecond: number) => (still() ? 1 : 1 - Math.exp(-perSecond * dt));
      for (const k of ['day', 'dusk', 'haze'] as const) now[k] += (goal[k] - now[k]) * ease(3);
      const dot = hero.querySelector<HTMLElement>('.sh-sun');
      if (dot) {
        const h = hero.getBoundingClientRect();
        const d = dot.getBoundingClientRect();
        const to = [(d.left + d.width / 2 - h.left) / h.width, 1 - (d.top + d.height / 2 - h.top) / h.height];
        for (const i of [0, 1]) sun[i] += (to[i] - sun[i]) * ease(9);
        host.style.setProperty('--sx', `${to[0] * 100}%`);
        host.style.setProperty('--sy', `${(1 - to[1]) * 100}%`);
      }
      if (sky) {
        const { gl, u } = sky;
        gl.uniform2f(u.r, skyCanvas.width, skyCanvas.height);
        gl.uniform2f(u.s, sun[0], sun[1]);
        gl.uniform1f(u.t, clock);
        for (const k of ['day', 'dusk', 'haze'] as const) gl.uniform1f(u[k], now[k]);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
      if (smoke) {
        setNumber();
        fade = still() ? 1 : Math.min(1, fade + dt / 0.45);
        const { gl, u } = smoke;
        gl.uniform2f(u.r, smokeCanvas.width, smokeCanvas.height);
        gl.uniform1f(u.px, sharp);
        gl.uniform4f(u.box, box[0], box[1], box[2], box[3]);
        gl.uniform2f(u.m, mouse.x, mouse.y);
        gl.uniform1f(u.push, still() ? 0 : mouse.on);
        gl.uniform1f(u.t, clock + 20);
        gl.uniform1f(u.k, fade * fade * (3 - 2 * fade));
        gl.uniform1f(u.haze, now.haze);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
    }
    function frame(ms: number) {
      raf = 0;
      const gap = last ? (ms - last) / 1000 : 0;
      last = ms;
      const dt = Math.min(gap, 0.1);
      if (!still()) clock += dt;
      // Slow device: fewer pixels for the smoke, step by step; with no graphics chip, stand still.
      slow = gap > 0.03 ? slow + 1 : Math.max(0, slow - 1);
      if (slow > 15 && sharp > 0.6) { slow = 0; sharp *= 0.75; sizeSmoke(); }
      if (slow > 15 && gap > 0.1 && !still()) { slow = 0; live.current.onSlow(); }
      draw(dt);
      if (!still() && seen) wake();
      else last = 0;
    }
    const wake = () => { if (!raf) raf = requestAnimationFrame(frame); };
    refresh.current = wake;

    function resize() {
      W = hero.clientWidth;
      H = hero.clientHeight;
      skyCanvas.width = Math.round(W * 0.6);
      skyCanvas.height = Math.round(H * 0.6);
      sky?.gl.viewport(0, 0, skyCanvas.width, skyCanvas.height);
      shown = '';
      wake();
    }
    const sizes = new ResizeObserver(resize);
    sizes.observe(hero);
    const sight = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) wake(); });
    sight.observe(hero);
    document.fonts.ready.then(() => { shown = ''; wake(); });

    // The opening: night until the loader is gone, then the sun burns a hole in it.
    let watch: MutationObserver | null = null;
    let timer = 0;
    const open = () => { night.hidden = true; };
    const burn = () => {
      watch?.disconnect();
      night.classList.add('is-burning');
      timer = window.setTimeout(open, 1600);
    };
    if (!calm && scrollY < 40 && !location.hash) {
      night.hidden = false;
      const root = document.documentElement;
      if (root.classList.contains('is-loaded')) burn();
      else {
        watch = new MutationObserver(() => root.classList.contains('is-loaded') && burn());
        watch.observe(root, { attributes: true, attributeFilter: ['class'] });
        timer = window.setTimeout(burn, 4000); // never stay dark
      }
      for (const k of ['pointerdown', 'keydown', 'wheel', 'touchmove']) addEventListener(k, open, { once: true, passive: true });
    }

    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(timer);
      watch?.disconnect();
      sizes.disconnect();
      sight.disconnect();
      hero.removeEventListener('pointermove', move);
      hero.removeEventListener('pointerleave', leave);
      smokeCanvas.removeEventListener('webglcontextlost', lost);
      hero.classList.remove('smoking');
      for (const k of ['pointerdown', 'keydown', 'wheel', 'touchmove']) removeEventListener(k, open);
      refresh.current = () => {};
      sky = null;
    };
  }, []);

  return (
    <div ref={wrap} className="herosky" aria-hidden="true">
      <canvas className="herosky__sky" />
      <div className="herosky__night" hidden />
      <canvas className="herosky__smoke" />
    </div>
  );
}
