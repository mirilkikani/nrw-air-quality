// European Air Quality Index bands (EEA), hourly values in µg/m³.
// TODO verify: thresholds come from a search summary of airindex.eea.europa.eu (the site was down
// on 2026-12-17) and the colours are from memory. Check both against the EEA page, then remove this note.
export const BAND_COLORS = ['#50f0e6', '#50ccaa', '#f0e641', '#ff5050', '#960032', '#7d2181'] as const;
export const BAND_LIMITS = {
  no2: [10, 25, 60, 100, 150, Infinity],
  pm10: [15, 45, 120, 195, 270, Infinity],
} as const;

export type Pollutant = keyof typeof BAND_LIMITS;

export const bandOf = (p: Pollutant, v: number) => BAND_LIMITS[p].findIndex((limit) => v <= limit);
