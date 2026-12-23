'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { onScroll } from '@/engine';
import { copy, type Lang } from '@/data/site';

// Four-corner frame: name top left, nav top right. The language switch keeps the current page.
export function Header({ lang }: { lang: Lang }) {
  const pathname = usePathname();
  const bar = useRef<HTMLElement>(null);

  // Step aside while reading down, come back on the way up (keyboard focus always shows it, see CSS).
  useEffect(() => {
    bar.current?.classList.remove('is-away');
    const off = onScroll(({ y, velocity }) => {
      if (y < 120 || velocity < -0.5) bar.current?.classList.remove('is-away');
      else if (velocity > 0.5) bar.current?.classList.add('is-away');
    });
    return () => { off(); };
  }, [pathname]);
  const t = copy[lang];
  const other: Lang = lang === 'en' ? 'de' : 'en';
  const swapped = pathname.replace(/^\/(en|de)/, `/${other}`);
  const items = [
    { href: `/${lang}`, label: t.nav.forecast },
    { href: `/${lang}/history`, label: t.nav.history },
    { href: `/${lang}/ranking`, label: t.nav.ranking },
    { href: `/${lang}/check`, label: t.nav.check },
    { href: `/${lang}/about`, label: t.nav.about },
  ];

  return (
    <header className="frame" ref={bar}>
      <Link className="frame__name roll" href={`/${lang}`} data-text="NRW Air">
        <span>NRW Air</span>
      </Link>
      <nav className="frame__nav" aria-label="Main">
        {items.map((i) => (
          <Link key={i.href} className="roll" href={i.href} aria-current={pathname === i.href ? 'page' : undefined} data-text={i.label}>
            <span>{i.label}</span>
          </Link>
        ))}
        <Link className="roll" href={swapped} hrefLang={other} lang={other} data-text={t.langSwitch}>
          <span>{t.langSwitch}</span>
        </Link>
      </nav>
    </header>
  );
}
