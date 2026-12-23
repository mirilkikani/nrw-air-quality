import Link from 'next/link';
import { pages } from '@/data/pages';
import { copy, site, type Lang } from '@/data/site';

export function Finale({ lang }: { lang: Lang }) {
  const t = copy[lang].footer;
  const p = pages[lang];
  const more = [
    { href: `/${lang}/tips`, label: p.tips.title },
    { href: `/${lang}/about`, label: p.about.title },
    { href: `/${lang}/faq`, label: p.faq.title },
    { href: `/${lang}/credits`, label: p.credits.title },
  ];
  return (
    <footer className="finale">
      <p className="finale__built">{t.built}</p>
      <a className="finale__link roll" href={site.github} data-text={t.code}>
        <span>{t.code}</span>
      </a>
      <nav className="finale__more" aria-label={lang === 'de' ? 'Mehr' : 'More'}>
        {more.map((m) => <Link key={m.href} href={m.href}>{m.label}</Link>)}
      </nav>
      <p className="finale__credits">{t.credits}</p>
    </footer>
  );
}
