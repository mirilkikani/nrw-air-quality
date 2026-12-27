import type { CSSProperties } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Header } from '@/components/Header';
import { Motion } from '@/components/Motion';
import forecast from '@/data/forecast.json';
import { copy, isLang, langs, site } from '@/data/site';
import { archivo, body, figure, mono, serif } from '../fonts';
import '../globals.css';

export const dynamicParams = false;
export function generateStaticParams() {
  return langs.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: LayoutProps<'/[lang]'>): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  const t = copy[lang];
  return {
    metadataBase: new URL(site.url),
    title: { default: t.title, template: `%s | ${site.name}` },
    description: t.description,
    alternates: { canonical: `/${lang}`, languages: { en: '/en', de: '/de' } },
    openGraph: { type: 'website', siteName: site.name, locale: lang === 'de' ? 'de_DE' : 'en_GB' },
    twitter: { card: 'summary_large_image' },
  };
}

// Before first paint: hidden-until-revealed styles only apply when JS and motion are on.
const flags = `document.documentElement.classList.add('js');if(!matchMedia('(prefers-reduced-motion: reduce)').matches)document.documentElement.classList.add('motion')`;

// The page transition is tomorrow as a bar chart: NO2 per hour, mean of the stations, scaled 0 (cleanest) to 1 (worst).
const hazeByHour = (() => {
  const means = Array.from({ length: 24 }, (_, h) => {
    const v = forecast.stations.map((s) => s.no2[h]).filter((n): n is number => n !== null);
    return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
  });
  const known = means.filter((n): n is number => n !== null);
  const min = Math.min(...known);
  const range = Math.max(...known) - min || 1;
  return means.map((n) => (n === null ? 0 : Number(((n - min) / range).toFixed(2))));
})();

export default async function RootLayout({ children, params }: LayoutProps<'/[lang]'>) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const t = copy[lang];
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: site.name,
    url: `${site.url}/${lang}`,
    inLanguage: lang,
    description: t.description,
  };
  return (
    <html lang={lang} className={`${archivo.variable} ${serif.variable} ${body.variable} ${mono.variable} ${figure.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: flags }} />
      </head>
      <body>
        <a className="skip-link" href="#main">{t.skip}</a>
        <div id="gl" aria-hidden="true" />
        <div id="curtain" aria-hidden="true">
          <div className="curtain__bars">
            {hazeByHour.map((h, i) => <i key={i} style={{ '--h': h } as CSSProperties} />)}
          </div>
        </div>
        <Header lang={lang} />
        <main id="main" tabIndex={-1}>{children}</main>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
        <Motion />
      </body>
    </html>
  );
}
