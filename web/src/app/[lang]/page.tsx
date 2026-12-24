import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Finale } from '@/components/Finale';
import { Globe } from '@/components/Globe';
import { HowItWorks } from '@/components/HowItWorks';
import { SkyHero } from '@/components/SkyHero';
import { liveliestDays, longDay } from '@/data/days';
import forecast from '@/data/forecast.json';
import { globeCountries } from '@/data/globe';
import { pages } from '@/data/pages';
import { copy, isLang, site, type Lang } from '@/data/site';
import story from '@/data/story.json';

const num = (v: number, lang: Lang, digits = 1) => v.toFixed(digits).replace('.', lang === 'de' ? ',' : '.');

// Tomorrow's NO2 per station, cleanest first (real forecast values).
function ranking() {
  const max = Math.max(...forecast.stations.flatMap((s) => s.no2));
  return forecast.stations
    .map((s) => {
      const avg = s.no2.reduce((a, b) => a + b, 0) / s.no2.length;
      const peak = s.no2.indexOf(Math.max(...s.no2));
      return { name: s.name, code: s.code, avg, peak, haze: avg / max };
    })
    .sort((a, b) => a.avg - b.avg);
}

export default async function Home({ params }: PageProps<'/[lang]'>) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const t = copy[lang];
  const { how, hire } = pages[lang].home;
  const rows = ranking();
  const names = new Intl.DisplayNames([lang], { type: 'region' });
  const places = globeCountries().map((c) => ({ ...c, name: names.of(c.code) ?? c.code }));

  const [day] = liveliestDays(1);
  const facts: Record<string, string> = {
    empty: String(story.dots.filter((d) => d[1] === null).length),
    all: String(story.dots.length),
    calm: num(story.calm, lang),
    windy: num(story.windy, lang),
    miss: day ? num(day.miss, lang) : '',
    test: num(7.08, lang, 2),
  };
  const steps = how.steps.map((s) => ({ ...s, b: s.b.replace(/\{(\w+)\}/g, (_, k: string) => facts[k]) }));

  return (
    <>
      <SkyHero lang={lang} />

      <section className="quote" aria-labelledby="quote-h">
        <h2 id="quote-h" className="quote__text" data-split="lines">{t.quote.text}</h2>
        <p className="quote__meta" data-reveal="fade">
          <span lang={lang === 'en' ? 'de' : 'en'}>{t.quote.original}</span>
          <br />
          {t.quote.source}
        </p>
        <p className="quote__answer" data-reveal="fade">{t.quote.answer}</p>
      </section>

      {day && <HowItWorks heading={how.h} steps={steps} labels={how.labels} day={day} dayLabel={`${day.name}, ${longDay(day.day, lang)}`} />}

      <section className="list" aria-labelledby="list-h">
        <h2 id="list-h" className="list__heading" data-split="lines">{t.list.heading}</h2>
        <ol className="list__rows">
          {rows.map((r, i) => (
            <li key={r.code} className="row" data-reveal="up" data-delay={String(i * 0.04)}>
              <span className="row__swatch" aria-hidden="true" style={{ '--h': r.haze } as React.CSSProperties} />
              <span className="row__name">{r.name}</span>
              <span className="row__num">
                {num(r.avg, lang)} <small>µg/m³ NO2 · {t.list.average}</small>
              </span>
              <span className="row__peak">{t.list.peak} {String(r.peak).padStart(2, '0')}:00</span>
            </li>
          ))}
        </ol>
      </section>

      <section className="globesec" aria-labelledby="globe-h">
        <h2 id="globe-h" className="globesec__heading" data-split="lines">{t.globe.heading}</h2>
        <p className="globesec__lead" data-reveal="fade">{t.globe.lead}</p>
        <Globe countries={places} labels={t.globe} bands={copy[lang].ranking.bands} lang={lang} />
      </section>

      <section className="facts" aria-labelledby="facts-h">
        <h2 id="facts-h" className="facts__heading" data-split="lines">{t.model.heading}</h2>
        <dl className="facts__grid" data-reveal="up">
          <div><dt>NO2</dt><dd>{num(7.08, lang, 2)}</dd></div>
          <div><dt>PM10</dt><dd>{num(6.07, lang, 2)}</dd></div>
        </dl>
        <p className="facts__body" data-reveal="fade">{t.model.body}</p>
        <p className="facts__body" data-reveal="fade">{t.model.weak}</p>
        <p className="facts__body" data-reveal="up"><Link className="btn" href={`/${lang}/check`}><span>{t.model.game}</span></Link></p>
      </section>

      <section className="hire" id="hire" aria-labelledby="hire-h">
        <h2 id="hire-h" className="hire__heading" data-split="lines">{hire.h}</h2>
        <div className="hire__side">
          <p className="hire__lead" data-reveal="fade">{hire.lead}</p>
          <p className="hire__links" data-reveal="up">
            <a className="btn btn--fill" href={site.linkedin} rel="noopener"><span>{hire.linkedin}</span></a>
            <a className="btn" href={site.github} rel="noopener"><span>{hire.code}</span></a>
            <Link className="btn" href={`/${lang}/about`}><span>{hire.about}</span></Link>
          </p>
        </div>
        <dl className="hire__proof">
          {hire.proof.map((p) => (
            <div key={p.h} data-reveal="up"><dt>{p.h}</dt><dd>{p.b}</dd></div>
          ))}
        </dl>
      </section>

      <Finale lang={lang} />
    </>
  );
}
