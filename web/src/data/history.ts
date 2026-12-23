// History numbers, all computed from src/data/history.json (written by src/export_history.py).
import raw from './history.json';

const DAY = 86_400_000;
const utc = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
};

const startMs = utc(raw.from);
export const weekOf = (iso: string) => Math.floor((utc(iso) - startMs) / (7 * DAY));
export const weekCount = weekOf(raw.to) + 1;

type Day = [string, number, number];
const days = raw.days as Day[];

/** Weekly means of the city-wide daily values; null when a whole week is missing. */
function weekly() {
  const sums = Array.from({ length: weekCount }, () => ({ no2: 0, pm10: 0, n: 0 }));
  for (const [d, no2, pm10] of days) {
    const w = sums[weekOf(d)];
    w.no2 += no2; w.pm10 += pm10; w.n += 1;
  }
  return sums.map((w, i) => ({
    start: new Date(startMs + i * 7 * DAY).toISOString().slice(0, 10),
    no2: w.n ? w.no2 / w.n : null,
    pm10: w.n ? w.pm10 / w.n : null,
  }));
}

export const weeks = weekly();
// Stretch the colours between the 5th and 95th percentile, so ordinary weeks still show a difference.
function scale(key: 'no2' | 'pm10') {
  const sorted = weeks.flatMap((w) => (w[key] === null ? [] : [w[key] as number])).sort((a, b) => a - b);
  const lo = sorted[Math.floor(sorted.length * 0.05)];
  const hi = sorted[Math.floor(sorted.length * 0.95)];
  return (v: number | null) => (v === null ? 0 : Math.min(1, Math.max(0, (v - lo) / (hi - lo))));
}
const sNo2 = scale('no2');
const sPm10 = scale('pm10');

/** 0 (clean week) to 1 (hazy week) per week: the colour of each diary cell. */
export const weekHaze = weeks.map((w) => ({ no2: sNo2(w.no2), pm10: sPm10(w.pm10) }));

/** Weeks whose Monday falls in December, January or February. */
export const winterWeeks = weeks.flatMap((w, i) => ([12, 1, 2].includes(Number(w.start.slice(5, 7))) ? [i] : []));

const years = [...new Set(days.map(([d]) => Number(d.slice(0, 4))))];

/** Yearly NO2 averages. A year joins after 90 days: a few January days are not a yearly average. */
export const yearMeans = years.flatMap((year) => {
  const part = days.filter(([d]) => d.startsWith(String(year)));
  if (part.length < 90) return [];
  return [{ year, no2: part.reduce((a, d) => a + d[1], 0) / part.length, partial: raw.to.startsWith(String(year)) && !raw.to.endsWith('-12-31') }];
});

/** Year ticks for the diary: the row where each year starts. */
export const yearMarks = years.map((year) => ({ year, week: Math.max(0, weekOf(`${year}-01-01`)) }));

export const history = raw;
export const worstNo2Max = Math.max(...raw.worst.no2.map((d) => d.value));
export const worstPm10Max = Math.max(...raw.worst.pm10.map((d) => d.value));
