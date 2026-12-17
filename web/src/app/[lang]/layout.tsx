import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Header } from '@/components/Header';
import { Motion } from '@/components/Motion';
import { copy, isLang, langs, site } from '@/data/site';
import { archivo } from '../fonts';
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
    <html lang={lang} className={archivo.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: flags }} />
      </head>
      <body>
        <a className="skip-link" href="#main">{t.skip}</a>
        <div id="gl" aria-hidden="true" />
        <div id="curtain" aria-hidden="true"><div className="curtain__panel" /></div>
        <Header lang={lang} />
        <main id="main" tabIndex={-1}>{children}</main>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
        <Motion />
      </body>
    </html>
  );
}
