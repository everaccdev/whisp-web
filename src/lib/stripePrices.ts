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

// cents/currency are there so pages can do honest arithmetic on real
// prices (e.g. "bought separately" totals) instead of typing results in.
export type PriceLabel = { amount: string; per: string; cents: number; currency: string };

export function formatCents(cents: number, currency = 'usd'): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: currency.toUpperCase() }).format(cents / 100);
}

function label(p: Stripe.Price | null): PriceLabel | null {
  if (!p || p.unit_amount == null) return null;
  return {
    amount: formatCents(p.unit_amount, p.currency),
    per: p.recurring ? `/${p.recurring.interval}` : '',
    cents: p.unit_amount,
    currency: p.currency,
  };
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

// Whisp Premium's full price, which it moves to once the 500 founders
// accounts are all purchased (the owner's plan, Dec 2026; it may go higher
// later). Founders keep the rate they joined at. Pages show it only with
// `line` beside it, so it always reads as a plan, never as today's price.
export const PREMIUM_FULL_PRICE = { monthly: 799, annual: 9588 };

export function fullPrice(prices: { annual: PriceLabel; monthly: PriceLabel } | null) {
  const cur = prices?.annual.currency ?? 'usd';
  const monthly = formatCents(PREMIUM_FULL_PRICE.monthly, cur);
  const annual = formatCents(PREMIUM_FULL_PRICE.annual, cur);
  const off = (cents: number, full: number) => (full > cents ? Math.round((1 - cents / full) * 100) : 0);
  return {
    monthly,
    annual,
    saveAnnual: prices ? off(prices.annual.cents, PREMIUM_FULL_PRICE.annual) : 0,
    saveMonthly: prices ? off(prices.monthly.cents, PREMIUM_FULL_PRICE.monthly) : 0,
    line: `After the founders accounts are all purchased, Premium will move to its full price of ${monthly}/month (${annual}/year). Founders keep the rate they joined at for as long as they stay subscribed.`,
  };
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

// Wealspring founders (Wealspring alone), sold on Wealspring's site.
// Same lookup keys as Wealspring's lib/catalog.ts FOUNDERS_PRODUCTS.
export async function wealspringFounderPrices() {
  const [annual, monthly] = await Promise.all([
    priceLabelByLookupKey('wealspring_founders_annual'),
    priceLabelByLookupKey('wealspring_founders_monthly'),
  ]);
  return annual && monthly ? { annual, monthly } : null;
}

// Every paid Wealspring deck and expansion: its Stripe lookup key (from
// Wealspring's src/lib/catalog.ts) and its card count (from Wealspring's
// src/data/decks.json). Founders (Wealspring alone or the bundle) get all of
// them. /bundle's counts ("12 decks and 9 expansions, 661 cards") and its
// bought-one-by-one total come from these lists, so a new Wealspring deck or
// expansion is one line here (plus a card for the fan in bundle.astro).
const WEALSPRING_DECKS = [
  { key: 'deck_dream_archetypes', cards: 38 },
  { key: 'deck_animal_symbolism', cards: 40 },
  { key: 'deck_crystals_stones', cards: 36 },
  { key: 'deck_sacred_messengers', cards: 40 },
  { key: 'deck_inner_alchemist', cards: 36 },
  { key: 'deck_language_of_flowers', cards: 36 },
  { key: 'deck_love_connection', cards: 36 },
  { key: 'deck_shadow_garden', cards: 36 },
  { key: 'deck_norse', cards: 41 },
  { key: 'deck_trees_forests', cards: 44 },
  { key: 'deck_the_hidden_order', cards: 62 },
  { key: 'deck_ancestry_belonging', cards: 42 },
  { key: 'deck_the_sacred_many', cards: 110 },
  { key: 'deck_beasts_legends', cards: 92 },
];
const WEALSPRING_EXPANSIONS = [
  { key: 'expansion_hidden_light', cards: 18 },
  { key: 'expansion_sacred_presence', cards: 18 },
  { key: 'expansion_desert_canyon', cards: 18 },
  { key: 'expansion_woodlands_backyards', cards: 18 },
  { key: 'expansion_mountains_high_country', cards: 18 },
  { key: 'expansion_ocean_tide', cards: 30 },
  { key: 'expansion_after_dark', cards: 18 },
  { key: 'expansion_small_wonders', cards: 18 },
  { key: 'expansion_hidden_treasures', cards: 18 },
];
export const WEALSPRING_PAID_DECKS = WEALSPRING_DECKS.map((d) => d.key);
export const WEALSPRING_PAID_EXPANSIONS = WEALSPRING_EXPANSIONS.map((x) => x.key);
export const WEALSPRING_PREMIUM = {
  decks: WEALSPRING_DECKS.length,
  expansions: WEALSPRING_EXPANSIONS.length,
  cards: [...WEALSPRING_DECKS, ...WEALSPRING_EXPANSIONS].reduce((n, d) => n + d.cards, 0),
};

export async function wealspringDecksValue() {
  const keys = [...WEALSPRING_PAID_DECKS, ...WEALSPRING_PAID_EXPANSIONS];
  const labels = await Promise.all(keys.map(priceLabelByLookupKey));
  if (labels.some((l) => !l)) return null; // one missing Price = no total, never a partial one
  const cents = labels.reduce((sum, l) => sum + l!.cents, 0);
  return {
    amount: formatCents(cents, labels[0]!.currency),
    cents,
    decks: WEALSPRING_PAID_DECKS.length,
    expansions: WEALSPRING_PAID_EXPANSIONS.length,
  };
}
