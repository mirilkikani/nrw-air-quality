import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Finale } from '@/components/Finale';
import { links, pages } from '@/data/pages';
import { isLang } from '@/data/site';

export async function generateMetadata({ params }: PageProps<'/[lang]/tips'>): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  const t = pages[lang].tips;
  return {
    title: t.title,
    description: t.description,
    alternates: { canonical: `/${lang}/tips`, languages: { en: '/en/tips', de: '/de/tips' } },
  };
}

export default async function TipsPage({ params }: PageProps<'/[lang]/tips'>) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const t = pages[lang].tips;
  return (
    <>
      <section className="hhero" aria-labelledby="tp">
        <h1 id="tp" className="hhero__title" data-split="lines" data-intro>{t.h1}</h1>
        <p className="hhero__lead">{t.lead}</p>
      </section>

      <section className="prose">
        <ol className="tips">
          {t.items.map((i, n) => (
            <li key={i.h} className="tip" data-reveal="up">
              <span className="tip__n" aria-hidden="true">{String(n + 1).padStart(2, '0')}</span>
              <h2 className="tip__h">{i.h}</h2>
              <p className="tip__b">{i.b}</p>
            </li>
          ))}
        </ol>
        <aside className="prose__note" data-reveal="fade">
          <h2>{t.sourceHead}</h2>
          <p>{t.source}</p>
          <a className="prose__link" href={links.uba} lang="de" hrefLang="de" rel="noopener">{t.sourceLink}</a>
        </aside>
      </section>

      <Finale lang={lang} />
    </>
  );
}
