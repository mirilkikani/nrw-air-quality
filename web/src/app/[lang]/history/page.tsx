import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Finale } from '@/components/Finale';
import { HistoryStory } from '@/components/HistoryStory';
import { copy, isLang, type Lang } from '@/data/site';
import { history, weekHaze, weekOf, winterWeeks, yearMarks, yearMeans, worstNo2Max } from '@/data/history';

const num = (v: number, lang: Lang, digits = 1) => v.toFixed(digits).replace('.', lang === 'de' ? ',' : '.');
const day = (iso: string, lang: Lang) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString(lang === 'de' ? 'de-DE' : 'en-GB', {
    day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
  });
const locale = (lang: Lang) => (lang === 'de' ? 'de-DE' : 'en-GB');
const dayMonth = (iso: string, lang: Lang) => new Date(`${iso}T12:00:00Z`).toLocaleDateString(locale(lang), { day: 'numeric', month: 'long', timeZone: 'UTC' });
const monthYear = (iso: string, lang: Lang) => new Date(`${iso}T12:00:00Z`).toLocaleDateString(locale(lang), { month: 'long', year: 'numeric', timeZone: 'UTC' });
// Sky level for a chapter: its NO2 value against the worst day, stretched so the chapters differ visibly.
const hazeOf = (no2: number) => Math.min(1, (no2 / worstNo2Max) * 1.4);

export async function generateMetadata({ params }: PageProps<'/[lang]/history'>): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  const t = copy[lang].history;
  return {
    title: t.title,
    description: t.description,
    alternates: { canonical: `/${lang}/history`, languages: { en: '/en/history', de: '/de/history' } },
  };
}

export default async function HistoryPage({ params }: PageProps<'/[lang]/history'>) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const t = copy[lang].history;
  const u = t.unit;

  const chapters = [
    { haze: hazeOf(history.winter.no2), lit: winterWeeks },
    { haze: hazeOf(history.sunday.no2), lit: null },
    { haze: 1, lit: history.newYear.map((n) => weekOf(`${n.year}-01-01`)) },
    { haze: 1, lit: [...history.worst.no2, ...history.worst.pm10].map((d) => weekOf(d.day)) },
    { haze: hazeOf(history.mean.no2), lit: null },
  ];

  return (
    <>
      <section className="hhero" aria-labelledby="hh">
        <h1 id="hh" className="hhero__title" data-split="lines" data-intro>{t.h1}</h1>
        <p className="hhero__lead">{t.lead.replace('{to}', monthYear(history.to, lang))}</p>
      </section>

      <HistoryStory
        weeks={weekHaze}
        marks={yearMarks}
        chapters={chapters}
        label={t.diaryLabel}
        heads={{ no2: t.no2, pm10: t.pm10 }}
      >
        <article className="chapter" data-chapter>
          <h2 className="chapter__h" data-split="lines">{t.winter.h}</h2>
          <dl className="stats" data-reveal="up">
            <div><dt>{t.winter.a}</dt><dd>{num(history.winter.no2, lang)}</dd></div>
            <div><dt>{t.winter.b}</dt><dd>{num(history.summer.no2, lang)}</dd></div>
          </dl>
          <p className="chapter__unit">{u} {t.no2}</p>
          <p className="chapter__body" data-reveal="fade">{t.winter.body}</p>
        </article>

        <article className="chapter" data-chapter>
          <h2 className="chapter__h" data-split="lines">{t.sunday.h}</h2>
          <dl className="stats" data-reveal="up">
            <div><dt>{t.sunday.a}</dt><dd>{num(history.weekday.no2, lang)}</dd></div>
            <div><dt>{t.sunday.b}</dt><dd>{num(history.sunday.no2, lang)}</dd></div>
          </dl>
          <p className="chapter__unit">{u} {t.no2}</p>
          <p className="chapter__body" data-reveal="fade">{t.sunday.body}</p>
        </article>

        <article className="chapter" data-chapter>
          <h2 className="chapter__h" data-split="lines">{t.newYear.h}</h2>
          <dl className="stats" data-reveal="up">
            {history.newYear.map((n) => (
              <div key={n.year}><dt>1.1.{n.year}</dt><dd>{num(n.pm10, lang, 0)}</dd></div>
            ))}
          </dl>
          <p className="chapter__unit">{u} {t.pm10}</p>
          <p className="chapter__body" data-reveal="fade">{t.newYear.body.replace('{mean}', num(history.mean.pm10, lang))}</p>
        </article>

        <article className="chapter" data-chapter>
          <h2 className="chapter__h" data-split="lines">{t.worst.h}</h2>
          {(['no2', 'pm10'] as const).map((k) => (
            <div key={k} data-reveal="up">
              <h3 className="chapter__sub">{t.worst[k]} · {u} {t[k]}</h3>
              <ol className="days">
                {history.worst[k].slice(0, 3).map((d) => (
                  <li key={d.day}><span>{day(d.day, lang)}</span><b>{num(d.value, lang)}</b></li>
                ))}
              </ol>
            </div>
          ))}
          <p className="chapter__body" data-reveal="fade">{t.worst.body}</p>
        </article>

        <article className="chapter chapter--last" data-chapter>
          <h2 className="chapter__h" data-split="lines">{t.trend.h}</h2>
          <dl className="stats" data-reveal="up">
            {yearMeans.map((y) => (
              <div key={y.year}><dt>{y.year}{y.partial ? ` (${t.trend.partial.replace('{to}', dayMonth(history.to, lang))})` : ''}</dt><dd>{num(y.no2, lang)}</dd></div>
            ))}
          </dl>
          <p className="chapter__unit">{u} {t.trend.label}</p>
          <p className="chapter__body" data-reveal="fade">{t.trend.body}</p>
          <p className="chapter__method" data-reveal="fade">{t.method}</p>
        </article>
      </HistoryStory>

      <Finale lang={lang} />
    </>
  );
}
