// /sitemap.xml: the site's main public pages plus every blog article from
// HeyCatch (lastmod = the article's last update). Rendered on request and
// cached by the CDN for 5 minutes, like the blog itself.
import type { APIRoute } from 'astro';
import { getArticles, updatedDate, BLOG_CACHE_HEADER, SITE } from '../lib/heycatch';

export const prerender = false;

// Pages meant to be found in search. Share pages (/s, /p, /d …) and campaign
// landing pages are left out on purpose.
const STATIC_PAGES = [
  '/', '/about', '/discover', '/free-reflection', '/updates', '/founders',
  '/guides/', '/guides/synchronicity-apps/', '/guides/how-to-track-synchronicities/',
  '/guides/dream-journal-patterns/', '/contact', '/privacy', '/terms', '/blog',
];

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const GET: APIRoute = async () => {
  const articles = await getArticles();
  const newest = articles.map(updatedDate).filter(Boolean).sort().pop();

  const urls = [
    ...STATIC_PAGES.map((path) => {
      const lastmod = path === '/blog' && newest ? `<lastmod>${esc(newest)}</lastmod>` : '';
      return `<url><loc>${SITE}${path}</loc>${lastmod}</url>`;
    }),
    ...articles.map((a) => {
      const lastmod = updatedDate(a);
      return `<url><loc>${SITE}/blog/${esc(encodeURIComponent(a.slug))}</loc>${lastmod ? `<lastmod>${esc(lastmod)}</lastmod>` : ''}</url>`;
    }),
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`;
  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=0, must-revalidate',
      'Netlify-CDN-Cache-Control': BLOG_CACHE_HEADER,
    },
  });
};
