/* eslint-disable @next/next/no-html-link-for-pages -- no router here: this page replaces the whole document */
// Unmatched URLs (no /en or /de in front). Bypasses the layouts, so it brings its own html, fonts and CSS.
import type { Metadata } from 'next';
import { archivo } from './fonts';
import './globals.css';

export const metadata: Metadata = {
  title: 'Nothing here | NRW Air',
  description: 'This page does not exist.',
};

export default function GlobalNotFound() {
  return (
    <html lang="en" className={archivo.variable} style={{ '--haze': 0 } as React.CSSProperties}>
      <body className="nf">
        <main className="nf__main" id="main">
          <p className="nf__code">404</p>
          <h1 className="nf__title">Nothing here.</h1>
          <p className="nf__sub">At least the air is clean.</p>
          <p className="nf__sub" lang="de">Hier ist nichts. Wenigstens ist die Luft sauber.</p>
          <p className="nf__links">
            <a href="/en">Back to the forecast</a>
            <a href="/de" lang="de" hrefLang="de">Zurück zur Vorhersage</a>
          </p>
        </main>
      </body>
    </html>
  );
}
