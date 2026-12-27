import { Archivo, Playfair_Display } from 'next/font/google';

// One family, two personalities: the width axis carries the haze (wide = clean, narrow = hazy).
export const archivo = Archivo({ subsets: ['latin'], axes: ['wdth'], variable: '--font-archivo', display: 'swap' });

// Serif for the headline on the sky.
export const serif = Playfair_Display({ subsets: ['latin'], weight: '500', variable: '--font-serif', display: 'swap' });
