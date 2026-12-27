// Page change "wind": the page tears into thin strips and blows east; the next one settles in from the haze.
// If rain is forecast for tomorrow, the strips stand upright and the rain washes the page down instead.
import { gsap } from 'gsap';
import type { Transition } from '@/engine/transition';
import forecast from '@/data/forecast.json';

const LEAVE = 0.45; // seconds
const ENTER = 0.3;
const PUSH = 2200; // how far the fastest strip travels, in px (scale of the displacement map)
const NS = 'http://www.w3.org/2000/svg';
const RAINY = 1; // mm in a day; less than this counts as a dry day

export function wind(): Transition {
  // One strip every 8 px, each with its own speed. Red below 128 moves a strip to the right.
  const map = document.createElement('canvas');
  const rain = ((forecast as { rain_mm?: number }).rain_mm ?? 0) >= RAINY;
  map.width = rain ? 1600 : 4; map.height = rain ? 4 : 800;
  const g = map.getContext('2d')!;
  // Wind: rows that move right (red). Rain: columns that move down (green).
  for (let at = 0; at < (rain ? map.width : map.height); at += 8) {
    const speed = Math.round(20 + Math.random() * 105);
    g.fillStyle = rain ? `rgb(128,${speed},0)` : `rgb(${speed},128,0)`;
    if (rain) g.fillRect(at, 0, 8, 4); else g.fillRect(0, at, 4, 8);
  }
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('width', '0'); svg.setAttribute('height', '0'); svg.setAttribute('aria-hidden', 'true');
  svg.style.position = 'absolute';
  svg.innerHTML = `<filter id="wind" filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" color-interpolation-filters="sRGB">
    <feImage preserveAspectRatio="none" result="strips" href="${map.toDataURL()}"/>
    <feDisplacementMap in="SourceGraphic" in2="strips" scale="0" xChannelSelector="R" yChannelSelector="G"/></filter>`;
  const haze = document.createElement('div');
  haze.className = rain ? 'wind-haze is-rain' : 'wind-haze';
  // The haze crosses the screen sideways with the wind, or falls with the rain.
  const from = rain ? { yPercent: -30 } : { xPercent: -60 };
  const mid = rain ? { yPercent: 0 } : { xPercent: 0 };
  const to = rain ? { yPercent: 30 } : { xPercent: 60 };
  haze.setAttribute('aria-hidden', 'true');
  document.body.append(svg, haze);

  const filter = svg.querySelector('filter')!;
  const image = svg.querySelector('feImage')!;
  const push = svg.querySelector('feDisplacementMap')!;
  const state = { push: 0 };
  const draw = () => push.setAttribute('scale', state.push.toFixed(0));
  const page = () => document.getElementById('main')!;

  // Filter only what is on screen, so long pages stay fast.
  const frame = () => {
    const el = page();
    const box = { x: 0, y: Math.max(0, -el.getBoundingClientRect().top), width: innerWidth, height: innerHeight };
    for (const [key, value] of Object.entries(box)) {
      filter.setAttribute(key, String(value));
      image.setAttribute(key, String(value));
    }
    el.style.filter = 'url(#wind)';
    return el;
  };
  const clear = () => { gsap.set(page(), { clearProps: 'filter,opacity' }); gsap.set(haze, { autoAlpha: 0 }); };
  addEventListener('popstate', clear);

  return {
    leave: () => {
      const el = frame();
      return gsap.timeline()
        .fromTo(state, { push: 0 }, { push: PUSH, duration: LEAVE, ease: 'power2.in', onUpdate: draw }, 0)
        .fromTo(el, { opacity: 1 }, { opacity: 0, duration: LEAVE, ease: 'power3.in' }, 0)
        .fromTo(haze, { autoAlpha: 0, ...from }, { autoAlpha: 1, ...mid, duration: LEAVE, ease: 'none' }, 0);
    },
    enter: () => {
      const el = frame();
      return gsap.timeline({ onComplete: clear })
        .fromTo(state, { push: 260 }, { push: 0, duration: ENTER, ease: 'power3.out', onUpdate: draw }, 0)
        .fromTo(el, { opacity: 0 }, { opacity: 1, duration: ENTER, ease: 'power1.out' }, 0)
        .to(haze, { autoAlpha: 0, ...to, duration: ENTER, ease: 'none' }, 0);
    },
  };
}
