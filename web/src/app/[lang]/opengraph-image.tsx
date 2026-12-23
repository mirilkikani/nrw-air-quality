import { ImageResponse } from 'next/og';
import { copy, isLang, langs } from '@/data/site';

export const alt = 'NRW Air: tomorrow’s air over the Ruhr';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export function generateStaticParams() {
  return langs.map((lang) => ({ lang }));
}

// Same sky as the site: clear blue on top, smog brown at the horizon, one sun.
export default async function Image({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  const t = copy[isLang(lang) ? lang : 'en'];
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
          padding: 72, color: '#fff', background: 'linear-gradient(180deg, #285fae 0%, #285fae 45%, #6f665a 100%)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 30, fontWeight: 700 }}>
          <span>NRW Air</span>
          <span style={{ width: 44, height: 44, borderRadius: 22, background: '#ffd25a' }} />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ fontSize: 112, fontWeight: 800, lineHeight: 0.95, letterSpacing: -4, maxWidth: 1000 }}>
            {t.quote.text}
          </div>
          <div style={{ fontSize: 30, marginTop: 28 }}>{t.quote.source}</div>
        </div>
      </div>
    ),
    size,
  );
}
