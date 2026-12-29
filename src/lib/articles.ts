// Articles written and approved in Studio (whisp-studio.netlify.app). Studio's public feed only
// ever holds approved ones, and its HTML is made there from plain Markdown with everything escaped.
const FEED = 'https://us-central1-life-signs-be094.cloudfunctions.net/studioFeed?brand=whisp';

export interface ArticleCard { slug: string; title: string; description: string; published: string; updated: string; cover?: string; coverAlt?: string }
export interface Article extends ArticleCard { html: string; sources: { title: string; url: string }[] }

async function get(query = ''): Promise<{ status: number; data: any }> {
  try {
    const res = await fetch(FEED + query, { signal: AbortSignal.timeout(6000) });
    return { status: res.status, data: res.ok ? await res.json() : null };
  } catch (err) {
    console.error('studio articles', (err as Error).message);
    return { status: 0, data: null };
  }
}
/** Newest first. Empty when there are none; ok is false when the feed couldn't be reached. */
export async function listArticles(): Promise<{ ok: boolean; articles: ArticleCard[] }> {
  const { status, data } = await get();
  return { ok: status === 200 || status === 404, articles: data?.articles ?? [] };
}
/** The article, null when there isn't one, or undefined when the feed couldn't be reached. */
export async function getArticle(slug: string): Promise<Article | null | undefined> {
  if (!/^[a-z0-9-]{1,90}$/.test(slug)) return null;
  const { status, data } = await get(`&slug=${slug}`);
  return data?.article ?? (status === 404 ? null : undefined);
}
/** Netlify keeps the page for five minutes, then shows the old one while it fetches a new one. */
export function cachePage(headers: Headers, ok = true) {
  headers.set('Cache-Control', ok ? 'public, max-age=60' : 'no-store');
  if (ok) headers.set('Netlify-CDN-Cache-Control', 'public, durable, s-maxage=300, stale-while-revalidate=86400');
}
