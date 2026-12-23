import countries from '@/data/countries.json';
import forecast from '@/data/forecast.json';
import { bandOf, type Pollutant } from '@/data/bands';

export type GlobeCountry = {
  code: string; // ISO 3166-1 alpha-2, same codes as countries.json
  lat: number;
  lon: number;
  no2: number[]; // 24 hourly means over the places of this country
  pm10: number[];
};

// Germany comes from our own model (8 NRW stations). The other 7 come from countries.json.
// Centre points are for the glow on the globe, not borders.
const CENTRES: Record<string, [number, number]> = {
  DE: [51.0, 10.2], IN: [22.5, 79.0], NL: [52.2, 5.3], FR: [46.6, 2.4],
  PL: [52.0, 19.4], IT: [42.8, 12.6], GB: [54.0, -2.5], US: [39.8, -98.5],
};

// Average several equally long arrays, hour by hour: [[1,2],[3,4]] -> [2,3]
// Hours with no real value at all give NaN (not 0, because 0 would look like clean air).
export function meanByHour(series: (number | null)[][]): number[] {
  return Array.from({ length: 24 }, (_, hour) => {
    const values = series.map((place) => place[hour]).filter((v): v is number => v !== null);
    return values.reduce((sum, v) => sum + v, 0) / values.length;
  });
}

const group = (items: { no2: (number | null)[]; pm10: (number | null)[] }[]) => ({
  no2: meanByHour(items.map((i) => i.no2)),
  pm10: meanByHour(items.map((i) => i.pm10)),
});

export function globeCountries(): GlobeCountry[] {
  const codes = [...new Set(countries.cities.map((c) => c.country))];
  const foreign = codes.map((code) => ({
    code,
    ...group(countries.cities.filter((c) => c.country === code)),
  }));
  const de = { code: 'DE', ...group(forecast.stations) };
  return [de, ...foreign].map((c) => ({ ...c, lat: CENTRES[c.code][0], lon: CENTRES[c.code][1] }));
}

export const bandAt = (c: GlobeCountry, p: Pollutant, hour: number) => bandOf(p, c[p][hour]);
