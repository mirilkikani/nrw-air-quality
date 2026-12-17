import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Finale } from '@/components/Finale';
import { RankingRace, type Place } from '@/components/RankingRace';
import countries from '@/data/countries.json';
import forecast from '@/data/forecast.json';
import { copy, isLang } from '@/data/site';

export async function generateMetadata({ params }: PageProps<'/[lang]/ranking'>): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  const t = copy[lang].ranking;
  return {
    title: t.title,
    description: t.description,
    alternates: { canonical: `/${lang}/ranking`, languages: { en: '/en/ranking', de: '/de/ranking' } },
  };
}

export default async function RankingPage({ params }: PageProps<'/[lang]/ranking'>) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const t = copy[lang].ranking;
  const names = new Intl.DisplayNames([lang], { type: 'region' });

  const places: Place[] = [
    ...forecast.stations.map((s) => ({
      id: s.code, name: s.name, country: names.of('DE') ?? 'DE', kind: 'own' as const, no2: s.no2, pm10: s.pm10,
    })),
    ...countries.cities.map((c) => ({
      id: `${c.country}-${c.name}`, name: c.name, country: names.of(c.country) ?? c.country, kind: 'cams' as const,
      no2: c.no2, pm10: c.pm10,
    })),
  ];

  return (
    <>
      <section className="hhero" aria-labelledby="rh">
        <h1 id="rh" className="hhero__title" data-split="lines" data-intro>{t.h1}</h1>
        <p className="hhero__lead">{t.lead}</p>
      </section>

      <section className="racewrap" aria-label={t.title}>
        <RankingRace places={places} labels={t} lang={lang} />
        <p className="race__source">{t.source}</p>
      </section>

      <Finale lang={lang} />
    </>
  );
}
