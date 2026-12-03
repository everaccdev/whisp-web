// Display prices read straight from Stripe, so a page can never show an
// amount Stripe won't charge. Same approach as Wealspring's lib/stripe.ts
// (priceLabel): cached five minutes per Price, and null when Stripe can't be
// read, in which case pages leave the price out rather than guess.
import Stripe from 'stripe';
import { FOUNDERS_PRICE_IDS } from './founderCount';

const CACHE_TTL_MS = 5 * 60 * 1000;
const cache = new Map<string, { price: Stripe.Price | null; fetchedAt: number }>();

let client: Stripe | null | undefined;
function stripe(): Stripe | null {
  if (client === undefined) {
    const key = import.meta.env.STRIPE_SECRET_KEY as string | undefined;
    client = key ? new Stripe(key) : null;
  }
  return client;
}

export type PriceLabel = { amount: string; per: string };

function label(p: Stripe.Price | null): PriceLabel | null {
  if (!p || p.unit_amount == null) return null;
  const amount = new Intl.NumberFormat('en-US', { style: 'currency', currency: p.currency.toUpperCase() })
    .format(p.unit_amount / 100);
  return { amount, per: p.recurring ? `/${p.recurring.interval}` : '' };
}

async function cached(cacheKey: string, load: (s: Stripe) => Promise<Stripe.Price | null>) {
  const s = stripe();
  if (!s) return null;
  const hit = cache.get(cacheKey);
  if (hit && Date.now() - hit.fetchedAt < CACHE_TTL_MS) return label(hit.price);
  try {
    const price = await load(s);
    cache.set(cacheKey, { price, fetchedAt: Date.now() });
    return label(price);
  } catch (e) {
    console.error('stripePrices: could not read', cacheKey, (e as Error).message);
    return hit ? label(hit.price) : null; // a stale price beats none; never a made-up one
  }
}

export const priceLabelById = (id: string) =>
  cached(`id:${id}`, async (s) => {
    const p = await s.prices.retrieve(id);
    return p.active ? p : null;
  });

export const priceLabelByLookupKey = (lookupKey: string) =>
  cached(`lk:${lookupKey}`, async (s) => {
    const { data } = await s.prices.list({ lookup_keys: [lookupKey], active: true, limit: 1 });
    return data[0] ?? null;
  });

// Whisp founders: the same two Price IDs /api/checkout charges and the
// founder count reads (FOUNDERS_PRICE_IDS is [monthly, annual]).
export async function founderPrices() {
  const [monthlyId, annualId] = FOUNDERS_PRICE_IDS;
  const [annual, monthly] = await Promise.all([priceLabelById(annualId), priceLabelById(monthlyId)]);
  return annual && monthly ? { annual, monthly } : null;
}

// Whisp + Wealspring founders bundle, sold on Wealspring's site. Same lookup
// keys the founder count and Wealspring's catalog use.
export async function bundlePrices() {
  const [annual, monthly] = await Promise.all([
    priceLabelByLookupKey('bundle_founders_annual'),
    priceLabelByLookupKey('bundle_founders_monthly'),
  ]);
  return annual && monthly ? { annual, monthly } : null;
}
