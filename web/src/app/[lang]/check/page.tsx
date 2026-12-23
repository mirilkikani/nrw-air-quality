import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { CheckChart, type CheckDay } from '@/components/CheckChart';
import { Finale } from '@/components/Finale';
import check from '@/data/check.json';
import { copy, isLang } from '@/data/site';

// Test-period mean miss of the model, from docs/results_model.md (also used on the home page).
const TEST_MAE = { no2: 7.08, pm10: 6.07 };

export async function generateMetadata({ params }: PageProps<'/[lang]/check'>): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  const t = copy[lang].check;
  return {
    title: t.title,
    description: t.description,
    alternates: { canonical: `/${lang}/check`, languages: { en: '/en/check', de: '/de/check' } },
  };
}

export default async function CheckPage({ params }: PageProps<'/[lang]/check'>) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const t = copy[lang].check;

  return (
    <>
      <section className="hhero" aria-labelledby="ch">
        <h1 id="ch" className="hhero__title" data-split="lines" data-intro>{t.h1}</h1>
        <p className="hhero__lead">{t.lead}</p>
      </section>

      <section className="racewrap" aria-label={t.title}>
        <CheckChart days={check.days as CheckDay[]} labels={t} lang={lang} testMae={TEST_MAE} />
      </section>

      <Finale lang={lang} />
    </>
  );
}
