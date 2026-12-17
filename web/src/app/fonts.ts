import { Archivo } from 'next/font/google';

// One family, two personalities: the width axis carries the haze (wide = clean, narrow = hazy).
export const archivo = Archivo({ subsets: ['latin'], axes: ['wdth'], variable: '--font-archivo', display: 'swap' });
