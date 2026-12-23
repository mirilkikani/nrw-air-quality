// European Air Quality Index bands (EEA), hourly values in µg/m³.
// Limits: match two search summaries of airindex.eea.europa.eu (checked 2026-12-17 and 2026-12-22;
// the page itself was down, 503, so it was never read directly).
// Colours: our own, NOT confirmed as the EEA colours. Never call them "official".
// TODO verify: when the EEA page is back, read the limits there and swap in its colours.
export const BAND_COLORS = ['#50f0e6', '#50ccaa', '#f0e641', '#ff5050', '#960032', '#7d2181'] as const;
export const BAND_LIMITS = {
  no2: [10, 25, 60, 100, 150, Infinity],
  pm10: [15, 45, 120, 195, 270, Infinity],
} as const;

export type Pollutant = keyof typeof BAND_LIMITS;

export const bandOf = (p: Pollutant, v: number) => BAND_LIMITS[p].findIndex((limit) => v <= limit);
