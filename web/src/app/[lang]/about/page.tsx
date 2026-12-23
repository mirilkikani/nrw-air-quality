import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Finale } from '@/components/Finale';
import { pages } from '@/data/pages';
import { isLang, site } from '@/data/site';

export async function generateMetadata({ params }: PageProps<'/[lang]/about'>): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  const t = pages[lang].about;
  return {
    title: t.title,
    description: t.description,
    alternates: { canonical: `/${lang}/about`, languages: { en: '/en/about', de: '/de/about' } },
  };
}

export default async function AboutPage({ params }: PageProps<'/[lang]/about'>) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const t = pages[lang].about;
  return (
    <>
      <section className="hhero" aria-labelledby="ab">
        <h1 id="ab" className="hhero__title" data-split="lines" data-intro>{t.h1}</h1>
        <p className="hhero__lead">{t.lead}</p>
      </section>

      <section className="prose prose--cols" aria-labelledby="ab-why">
        <h2 id="ab-why" className="prose__h" data-split="lines">{t.why.h}</h2>
        <div className="prose__body">
          {t.why.body.map((p) => <p key={p} data-reveal="fade">{p}</p>)}
        </div>
      </section>

      <section className="prose prose--cols" aria-labelledby="ab-de">
        <h2 id="ab-de" className="prose__h" data-split="lines">{t.german.h}</h2>
        <div className="prose__body"><p data-reveal="fade">{t.german.body}</p></div>
      </section>

      <section className="prose prose--cols" aria-labelledby="ab-m">
        <h2 id="ab-m" className="prose__h" data-split="lines">{t.method.h}</h2>
        <ol className="prose__list">
          {t.method.steps.map((s) => (
            <li key={s.h} data-reveal="up"><h3>{s.h}</h3><p>{s.b}</p></li>
          ))}
        </ol>
      </section>

      <section className="prose prose--cols" aria-labelledby="ab-r">
        <h2 id="ab-r" className="prose__h" data-split="lines">{t.result.h}</h2>
        <div className="prose__body">
          <p data-reveal="fade">{t.result.body}</p>
          <p data-reveal="fade">{t.result.weak}</p>
        </div>
      </section>

      <section className="prose prose--cols" aria-labelledby="ab-w">
        <h2 id="ab-w" className="prose__h" data-split="lines">{t.wrong.h}</h2>
        <ul className="prose__list">
          {t.wrong.items.map((s) => (
            <li key={s.h} data-reveal="up"><h3>{s.h}</h3><p>{s.b}</p></li>
          ))}
        </ul>
      </section>

      <section className="prose prose--cols" aria-labelledby="ab-c">
        <h2 id="ab-c" className="prose__h">{t.contact.h}</h2>
        <div className="prose__body">
          <p>{t.contact.body}</p>
          <p className="hire__links">
            <a className="btn btn--fill" href={site.linkedin} rel="noopener"><span>LinkedIn</span></a>
            <a className="btn" href={site.github} rel="noopener"><span>{t.contact.link}</span></a>
          </p>
        </div>
      </section>

      <Finale lang={lang} />
    </>
  );
}
