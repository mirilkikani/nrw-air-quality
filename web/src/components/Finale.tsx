import { copy, site, type Lang } from '@/data/site';

export function Finale({ lang }: { lang: Lang }) {
  const t = copy[lang].footer;
  return (
    <footer className="finale">
      <p className="finale__built">{t.built}</p>
      <a className="finale__link roll" href={site.github} data-text={t.code}>
        <span>{t.code}</span>
      </a>
      <p className="finale__credits">{t.credits}</p>
    </footer>
  );
}
