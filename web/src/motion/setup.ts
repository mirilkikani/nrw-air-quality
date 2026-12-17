// Global motion: runs once on the client, before the first page initializes.
import { gsap } from 'gsap';
import { ease, setLoaderExit, setLoaderFormat, setTransition } from '@/engine';
import { setupSky } from './sky';

export function setupMotion() {
  // The loader counts through tomorrow's hours: 00:00 to 23:00.
  setLoaderFormat((p) => `${String(Math.round((p / 100) * 23)).padStart(2, '0')}:00`);
  // Exit: the coal-dust curtain blows off to the east, like the west wind clearing smog.
  setLoaderExit((root) =>
    gsap.timeline()
      .to(root.querySelectorAll('[data-loader-out]'), { xPercent: 40, autoAlpha: 0, duration: 0.6, ease: ease.inOut, stagger: 0.05 })
      .to(root, { clipPath: 'inset(0% 0% 0% 100%)', duration: 1, ease: ease.inOut }, '-=0.3'),
  );
  // Page change: a bank of coal dust drifts in from the west, then moves on to the east.
  setTransition({
    leave: (c) => gsap.timeline()
      .set(c, { autoAlpha: 1 })
      .fromTo(c.querySelector('.curtain__panel'), { xPercent: -100 }, { xPercent: 0, duration: 0.85, ease: ease.inOut }),
    enter: (c) => gsap.timeline()
      .to(c.querySelector('.curtain__panel'), { xPercent: 100, duration: 0.95, ease: ease.inOut })
      .set(c, { autoAlpha: 0 }),
  });
  setupSky();
}
