import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Finale } from '@/components/Finale';
import { pages } from '@/data/pages';
import { isLang } from '@/data/site';

export async function generateMetadata({ params }: PageProps<'/[lang]/credits'>): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  const t = pages[lang].credits;
  return {
    title: t.title,
    description: t.description,
    alternates: { canonical: `/${lang}/credits`, languages: { en: '/en/credits', de: '/de/credits' } },
  };
}

type Entry = { name: string; text: string; href?: string };
function List({ items }: { items: readonly Entry[] }) {
  return (
    <dl className="credits__list">
      {items.map((i) => (
        <div key={i.name} data-reveal="up">
          <dt>{i.href ? <a href={i.href} rel="noopener">{i.name}</a> : i.name}</dt>
          <dd>{i.text}</dd>
        </div>
      ))}
    </dl>
  );
}

export default async function CreditsPage({ params }: PageProps<'/[lang]/credits'>) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const t = pages[lang].credits;
  return (
    <>
      <section className="hhero" aria-labelledby="cr">
        <h1 id="cr" className="hhero__title" data-split="lines" data-intro>{t.h1}</h1>
        <p className="hhero__lead">{t.lead}</p>
      </section>

      <section className="prose credits">
        <div className="credits__col">
          <h2 className="credits__h">{t.data}</h2>
          <List items={t.data_items} />
        </div>
        <div className="credits__col">
          <h2 className="credits__h">{t.tools}</h2>
          <List items={t.tools_items} />
          <p className="credits__note">{t.note}</p>
        </div>
      </section>

      <Finale lang={lang} />
    </>
  );
}
