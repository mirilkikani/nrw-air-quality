// Recent station-days for the How it works story and the game, from check.json (new every day).
import check from './check.json';

type Values = (number | null)[];
export type StationDay = { day: string; name: string; forecast: number[]; measured: Values; miss: number };

/** Days with the biggest ups and downs in NO2 first; days with many empty hours are left out. */
export function liveliestDays(count: number): StationDay[] {
  const all = check.days.flatMap((d) => d.stations.flatMap((s) => {
    const forecast = s.no2.forecast as Values;
    const measured = s.no2.measured as Values;
    const known = measured.filter((v): v is number => v !== null);
    if (known.length < 20 || forecast.some((v) => v === null)) return [];
    const f = forecast as number[];
    const miss = measured.reduce<number>((a, v, i) => (v === null ? a : a + Math.abs(v - f[i])), 0) / known.length;
    return [{ day: d.day, name: s.name, forecast: f, measured, miss, range: Math.max(...known) - Math.min(...known) }];
  }));
  return all
    .sort((a, b) => b.range - a.range)
    .slice(0, count)
    .map((d) => ({ day: d.day, name: d.name, forecast: d.forecast, measured: d.measured, miss: d.miss }));
}

export const longDay = (iso: string, lang: string) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString(lang === 'de' ? 'de-DE' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
