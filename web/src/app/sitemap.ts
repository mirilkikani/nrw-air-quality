import type { MetadataRoute } from 'next';
import { langs, site } from '@/data/site';

export default function sitemap(): MetadataRoute.Sitemap {
  return langs.map((l) => ({ url: `${site.url}/${l}` }));
}
