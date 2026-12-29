// Every public page meant to be found, including articles from Studio.
export const prerender = false;
import type { APIRoute } from 'astro';
import { listArticles, cachePage } from '../lib/articles';
import { GUIDES } from '../lib/guides';

const SITE = 'https://getwhisp.app';
const PAGES = ['/', '/about', '/free-reflection', '/founders', '/updates', '/contact', '/privacy', '/terms', '/guides/'];

export const GET: APIRoute = async () => {
  const { ok, articles } = await listArticles();
  const made = GUIDES.map((g) => g.href);
  const urls = [
    ...[...PAGES, ...made].map((p) => `<url><loc>${SITE}${p}</loc></url>`),
    ...articles.filter((a) => !made.includes(`/guides/${a.slug}/`)).map((a) => `<url><loc>${SITE}/guides/${a.slug}/</loc><lastmod>${a.updated.slice(0, 10)}</lastmod></url>`),
  ];
  const headers = new Headers({ 'Content-Type': 'application/xml; charset=utf-8' });
  cachePage(headers, ok);
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`, { headers });
};
