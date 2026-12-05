// Christmas 2026 Meta campaign: shared config for /noticed, /get and /bundle.
// See CLAUDE-CODE-CAMPAIGN-LANDING-PAGES.md for the brief these pages follow.

export const CAMPAIGN = {
  // ISO date string, e.g. '2026-12-31'. null = show no deadline anywhere.
  founderDeadline: null as string | null,
  // The bundle is featured as this month's deal. A label only: no end date
  // or countdown is implied. Set to null when it's no longer featured and
  // every "Cyber Month" mention on /bundle disappears.
  featuredLabel: 'Cyber Month' as string | null,
  wealspringFoundersUrl: (import.meta.env.PUBLIC_WEALSPRING_FOUNDERS_URL as string | undefined) ?? '',
};

// Where /bundle hands off when PUBLIC_WEALSPRING_FOUNDERS_URL is unset.
// Deliberately the known Wealspring app domain (used on /updates), not a
// guessed founders URL.
export const WEALSPRING_FALLBACK_URL = 'https://wealspring.web.app';

// Wealspring's founders page doesn't yet read ?product=bundle (it always
// opens on Wealspring alone), so /bundle tells people to choose
// "Wealspring + Whisp" there. Set true once Wealspring preselects it.
export const WEALSPRING_PRESELECTS_BUNDLE = false;

// Ads set utm_content; ?s= wins when both are present.
export const STORY_BY_UTM_CONTENT: Record<string, string> = {
  exit222: 'exit222',
  schoolrun: 'schoolrun',
  numbers: 'numbers',
  cat: 'cat',
  yearend: 'yearend',
  jay: 'jay',
  dreams: 'dreams',
  signs: 'signs',
  sage: 'sage',
};

// The cat story's beat (b) names Richard's girlfriend. He hasn't confirmed
// that yet: set to false and the beat reads "three different people".
export const CAT_MENTIONS_GIRLFRIEND = true;

// Store links: same App Store URL as the homepage hero; Google Play differs
// only in pcampaignid so installs from /get are attributable in Play Console.
export const APP_STORE_URL = 'https://apps.apple.com/app/id6777561873';
export const GOOGLE_PLAY_URL = 'https://play.google.com/store/apps/details?id=com.eyeswidewellness.whisp&pcampaignid=web_get';

// Which campaign screenshots exist in public/images/campaign/. Read with
// fs at BUILD time in astro.config.mjs (Vite define), because /noticed is
// server-rendered on Netlify, where public/ isn't in the function bundle and
// a request-time fs check would always say "missing". A slot whose file
// isn't there renders nothing. Restart `npm run dev` after adding a file.
declare const __CAMPAIGN_IMAGES__: string[];
const CAMPAIGN_IMAGES: string[] = typeof __CAMPAIGN_IMAGES__ !== 'undefined' ? __CAMPAIGN_IMAGES__ : [];

export function campaignImage(name: string): string | null {
  return CAMPAIGN_IMAGES.includes(name) ? `/images/campaign/${name}` : null;
}

export function formatDeadline(iso: string): string {
  return new Date(`${iso}T12:00:00`).toLocaleDateString('en-US', {
    month: 'long', day: 'numeric', year: 'numeric',
  });
}
