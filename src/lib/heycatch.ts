// HeyCatch blog articles (https://api.heycatch.ai/v1), read at request time.
// Articles are never copied into this repo or a database: every page asks the
// API, and the CDN keeps each response for a few minutes (see BLOG_CACHE_HEADER).
//
// The key lives in the HEYCATCH_API_KEY environment variable (Netlify site
// settings). Without it, or when the API is down, the blog simply shows no
// articles; it never breaks the build or the rest of the site.
import sanitizeHtml from 'sanitize-html';

// HEYCATCH_API_BASE only exists for local testing against a mock server.
const API_BASE =
  (typeof process !== 'undefined' && process.env?.HEYCATCH_API_BASE) || 'https://api.heycatch.ai/v1';
const PAGE_SIZE = 50;
const MEMORY_TTL_MS = 120_000;

export const SITE = 'https://getwhisp.app';

// Netlify's CDN serves the page for 5 minutes, then refreshes it in the
// background while still serving the old copy.
export const BLOG_CACHE_HEADER = 'public, durable, s-maxage=300, stale-while-revalidate=86400';

export interface ArticleSummary {
  id: string;
  slug: string;
  title: string;
  meta_description?: string | null;
  published?: string | null;
  updated?: string | null;
  read_time?: number | null;
  keywords?: string[] | null;
  language?: string | null;
  published_at?: string | null;
  updated_at?: string | null;
  featured_image?: string | null;
  hero_image_url?: string | null;
}

export interface Article extends ArticleSummary {
  content_html?: string | null;
  content_markdown?: string | null;
  jsonLd?: Record<string, unknown> | null;
}

function apiKey(): string | undefined {
  // Netlify functions read process.env at runtime; astro dev/build read
  // import.meta.env from .env files.
  const fromProcess = typeof process !== 'undefined' ? process.env?.HEYCATCH_API_KEY : undefined;
  return fromProcess || (import.meta.env.HEYCATCH_API_KEY as string | undefined) || undefined;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// Returns the parsed body, or null for 404. Throws on anything else, so the
// callers can fall back without crashing.
async function get<T>(path: string, params: Record<string, string | number> = {}): Promise<T | null> {
  const key = apiKey();
  if (!key) throw new Error('HEYCATCH_API_KEY is not set');
  const url = new URL(API_BASE + path);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, String(v));
  url.searchParams.set('key', key);

  for (let attempt = 0; attempt < 2; attempt++) {
    // Short timeout: the nav asks for the article list on every page, so a slow
    // API must not slow the rest of the site.
    const res = await fetch(url, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(4000) });
    if (res.ok) return (await res.json()) as T;
    if (res.status === 404) return null;
    if (res.status === 429 && attempt === 0) {
      const wait = Math.min(Number(res.headers.get('retry-after')) || 2, 10);
      await sleep(wait * 1000);
      continue;
    }
    // 401 = missing/wrong key, 403 = revoked key or deleted project.
    throw new Error(`HeyCatch ${path} returned ${res.status}`);
  }
  throw new Error(`HeyCatch ${path} rate limited`);
}

let listCache: { at: number; articles: ArticleSummary[] } | null = null;

/** Every published article, newest first. Empty on any error. */
export async function getArticles(): Promise<ArticleSummary[]> {
  if (listCache && Date.now() - listCache.at < MEMORY_TTL_MS) return listCache.articles;
  try {
    const all: ArticleSummary[] = [];
    for (let offset = 0; offset < 5000; offset += PAGE_SIZE) {
      const page = await get<{ articles?: ArticleSummary[]; data?: ArticleSummary[]; total?: number }>(
        '/articles', { limit: PAGE_SIZE, offset },
      );
      const items = page?.articles ?? page?.data ?? [];
      all.push(...items);
      const total = page?.total ?? all.length;
      if (items.length < PAGE_SIZE || all.length >= total) break;
    }
    const articles = all.filter((a) => a && a.slug && a.title);
    listCache = { at: Date.now(), articles };
    return articles;
  } catch (err) {
    console.error('[blog] could not list articles:', (err as Error).message);
    // Remember the failure too, so one outage doesn't mean one slow call per page.
    listCache = { at: Date.now(), articles: listCache?.articles ?? [] };
    return listCache.articles;
  }
}

/** One article, or null when it doesn't exist or the API can't be reached. */
export async function getArticle(slug: string): Promise<Article | null> {
  try {
    const body = await get<Article | { article?: Article; data?: Article }>(`/articles/${encodeURIComponent(slug)}`);
    if (!body) return null;
    const article = ('article' in body && body.article) || ('data' in body && body.data) || (body as Article);
    return article && article.title ? article : null;
  } catch (err) {
    console.error(`[blog] could not load article "${slug}":`, (err as Error).message);
    return null;
  }
}

// ---------- rendering helpers ----------

/** Sanitises article HTML. Keeps ids (the table of contents links to them). */
export function cleanHtml(html: string): string {
  return sanitizeHtml(html, {
    allowedTags: [
      'h2', 'h3', 'h4', 'p', 'br', 'hr', 'strong', 'b', 'em', 'i', 'u', 's', 'blockquote',
      'ul', 'ol', 'li', 'a', 'code', 'pre', 'figure', 'figcaption', 'img',
      'table', 'thead', 'tbody', 'tr', 'th', 'td', 'details', 'summary', 'span', 'div', 'sup', 'sub',
    ],
    allowedAttributes: {
      '*': ['id'],
      a: ['href', 'title', 'rel', 'target'],
      img: ['src', 'alt', 'width', 'height', 'loading'],
      th: ['colspan', 'rowspan', 'scope'],
      td: ['colspan', 'rowspan'],
    },
    allowedSchemes: ['http', 'https', 'mailto'],
    transformTags: {
      // The page title is the only h1.
      h1: 'h2',
      a: (tagName, attribs) => {
        const external = /^https?:\/\//i.test(attribs.href || '') && !attribs.href.startsWith(SITE);
        return {
          tagName,
          attribs: external ? { ...attribs, rel: 'noopener noreferrer', target: '_blank' } : attribs,
        };
      },
      img: (tagName, attribs) => ({ tagName, attribs: { ...attribs, loading: 'lazy' } }),
    },
  });
}

/** Table of contents from h2 ids, skipping the FAQ heading. */
export function tableOfContents(html: string): { id: string; text: string }[] {
  const out: { id: string; text: string }[] = [];
  const re = /<h2\b[^>]*\bid="([^"]+)"[^>]*>([\s\S]*?)<\/h2>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html))) {
    const text = m[2].replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&#39;|&#x27;/g, "'").replace(/&quot;/g, '"').trim();
    if (!text || /^(faq|faqs|frequently asked questions)\b/i.test(text)) continue;
    out.push({ id: m[1], text });
  }
  return out;
}

export function articleDate(a: ArticleSummary): string | null {
  return a.published || a.published_at || null;
}

export function updatedDate(a: ArticleSummary): string | null {
  return a.updated || a.updated_at || articleDate(a);
}

export function prettyDate(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso.length === 10 ? `${iso}T12:00:00Z` : iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
}

/** JSON for a <script type="application/ld+json">, safe against "</script>". */
export function jsonLdScript(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

const RTL = ['ar', 'fa', 'he', 'ur', 'yi', 'ps', 'sd', 'ug', 'dv', 'ku'];
export function textDirection(lang: string | null | undefined): 'rtl' | 'ltr' {
  return lang && RTL.includes(lang.toLowerCase().split('-')[0]) ? 'rtl' : 'ltr';
}
