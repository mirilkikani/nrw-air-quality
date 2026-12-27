import { Archivo } from 'next/font/google';
import localFont from 'next/font/local';

// One family, two personalities: the width axis carries the haze (wide = clean, narrow = hazy).
export const archivo = Archivo({ subsets: ['latin'], axes: ['wdth'], variable: '--font-archivo', display: 'swap' });

// The hero's own faces, served from this site: serif headline, plain text, mono menu and buttons, big number.
export const serif = localFont({ src: './fonts-hero/playfair-display-latin-500-normal.woff2', weight: '500', variable: '--font-serif', display: 'swap' });
export const body = localFont({
  src: [
    { path: './fonts-hero/inter-latin-400-normal.woff2', weight: '400' },
    { path: './fonts-hero/inter-latin-500-normal.woff2', weight: '500' },
  ],
  variable: '--font-body', display: 'swap',
});
export const mono = localFont({ src: './fonts-hero/dm-mono-latin-400-normal.woff2', weight: '400', variable: '--font-mono', display: 'swap' });
export const figure = localFont({ src: './fonts-hero/archivo-latin-700-normal.woff2', weight: '700', variable: '--font-figure', display: 'swap' });
