// Page change "wind": the page tears into thin strips and blows east; the next one settles in from the haze.
import { gsap } from 'gsap';
import type { Transition } from '@/engine/transition';

const LEAVE = 0.45; // seconds
const ENTER = 0.3;
const PUSH = 2200; // how far the fastest strip travels, in px (scale of the displacement map)
const NS = 'http://www.w3.org/2000/svg';

export function wind(): Transition {
  // One strip every 8 px, each with its own speed. Red below 128 moves a strip to the right.
  const map = document.createElement('canvas');
  map.width = 4; map.height = 800;
  const g = map.getContext('2d')!;
  for (let y = 0; y < map.height; y += 8) {
    g.fillStyle = `rgb(${Math.round(20 + Math.random() * 105)},128,0)`;
    g.fillRect(0, y, 4, 8);
  }
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('width', '0'); svg.setAttribute('height', '0'); svg.setAttribute('aria-hidden', 'true');
  svg.style.position = 'absolute';
  svg.innerHTML = `<filter id="wind" filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" color-interpolation-filters="sRGB">
    <feImage preserveAspectRatio="none" result="strips" href="${map.toDataURL()}"/>
    <feDisplacementMap in="SourceGraphic" in2="strips" scale="0" xChannelSelector="R" yChannelSelector="G"/></filter>`;
  const haze = document.createElement('div');
  haze.className = 'wind-haze';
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
        .fromTo(haze, { autoAlpha: 0, xPercent: -60 }, { autoAlpha: 1, xPercent: 0, duration: LEAVE, ease: 'none' }, 0);
    },
    enter: () => {
      const el = frame();
      return gsap.timeline({ onComplete: clear })
        .fromTo(state, { push: 260 }, { push: 0, duration: ENTER, ease: 'power3.out', onUpdate: draw }, 0)
        .fromTo(el, { opacity: 0 }, { opacity: 1, duration: ENTER, ease: 'power1.out' }, 0)
        .to(haze, { autoAlpha: 0, xPercent: 60, duration: ENTER, ease: 'none' }, 0);
    },
  };
}
