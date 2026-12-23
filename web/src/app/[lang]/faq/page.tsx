import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Finale } from '@/components/Finale';
import { pages } from '@/data/pages';
import { isLang } from '@/data/site';

export async function generateMetadata({ params }: PageProps<'/[lang]/faq'>): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  const t = pages[lang].faq;
  return {
    title: t.title,
    description: t.description,
    alternates: { canonical: `/${lang}/faq`, languages: { en: '/en/faq', de: '/de/faq' } },
  };
}

export default async function FaqPage({ params }: PageProps<'/[lang]/faq'>) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const t = pages[lang].faq;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    inLanguage: lang,
    mainEntity: t.items.map((i) => ({
      '@type': 'Question',
      name: i.q,
      acceptedAnswer: { '@type': 'Answer', text: i.a },
    })),
  };
  return (
    <>
      <section className="hhero" aria-labelledby="fq">
        <h1 id="fq" className="hhero__title" data-split="lines" data-intro>{t.h1}</h1>
        <p className="hhero__lead">{t.lead}</p>
      </section>

      <section className="prose">
        <div className="faq">
          {t.items.map((i) => (
            <details key={i.q} className="faq__item">
              <summary className="faq__q"><span>{i.q}</span><span className="faq__plus" aria-hidden="true" /></summary>
              <p className="faq__a">{i.a}</p>
            </details>
          ))}
        </div>
      </section>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />

      <Finale lang={lang} />
    </>
  );
}
