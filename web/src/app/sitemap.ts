import type { MetadataRoute } from 'next';
import { langs, site } from '@/data/site';

const paths = ['', '/history', '/ranking', '/check', '/tips', '/about', '/faq', '/credits'];

export default function sitemap(): MetadataRoute.Sitemap {
  return langs.flatMap((l) => paths.map((p) => ({ url: `${site.url}/${l}${p}` })));
}
