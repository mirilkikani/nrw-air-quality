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
  // Page change: tomorrow's 24 hours rise from the ground like a bar chart, then lift away, midnight to midnight.
  setTransition({
    leave: (c) => gsap.timeline()
      .set(c, { autoAlpha: 1 })
      .fromTo(c.querySelectorAll('.curtain__bars i'), { scaleY: 0, transformOrigin: '50% 100%' }, { scaleY: 1, duration: 0.55, ease: 'power3.inOut', stagger: 0.012 }),
    enter: (c) => gsap.timeline()
      .set(c.querySelectorAll('.curtain__bars i'), { transformOrigin: '50% 0%' })
      .to(c.querySelectorAll('.curtain__bars i'), { scaleY: 0, duration: 0.6, ease: 'power3.inOut', stagger: 0.012 })
      .set(c, { autoAlpha: 0 }),
  });
  setupSky();
}
