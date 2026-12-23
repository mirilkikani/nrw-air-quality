'use client';
// The pipeline as five layers of air. Each step is a full-width sheet that sticks and stacks (plain CSS
// sticky, so no scroll-jacking), and each layer is cleaner than the one before: smog to clear sky.
import { useRef } from 'react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { usePage } from '@/engine/next';
import { setHaze } from '@/motion/sky';

type Step = { h: string; n: string; b: string };

export function Pipeline({ heading, steps }: { heading: string; steps: readonly Step[] }) {
  const stack = useRef<HTMLOListElement>(null);
  const last = steps.length - 1;

  // The layers cover the sky, so it changes once, unseen, behind them: clear when the last layer lifts.
  // (One tween per layer restyled the whole page five times and cost a throttled phone its frame rate.)
  usePage(() => {
    let before = 0.35; // the sky the visitor came from, given back on the way up
    ScrollTrigger.create({
      trigger: stack.current,
      start: 'center center',
      onEnter: () => {
        before = Number(getComputedStyle(document.documentElement).getPropertyValue('--haze')) || 0;
        setHaze(0, true);
      },
      onLeaveBack: () => setHaze(before, true),
    });
  });

  return (
    <section className="pipe" aria-labelledby="pipe-h">
      <h2 id="pipe-h" className="pipe__heading" data-split="lines">{heading}</h2>
      <ol className="pipe__stack" ref={stack}>
        {steps.map((s, i) => (
          <li key={s.h} className="pipe__band" style={{ '--i': i, '--h': 1 - i / last } as React.CSSProperties}>
            <h3 className="pipe__tab"><span>{s.h}</span><span aria-hidden="true">{i + 1}/{steps.length}</span></h3>
            <p className="pipe__n">{s.n}</p>
            <p className="pipe__b">{s.b}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
