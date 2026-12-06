// Feature lists for /bundle. Every line is taken from something each app
// already says publicly, so the bundle page claims nothing new:
//   Whisp:      src/pages/index.astro (#features, "The whole picture",
//               "Gets sharper"), src/pages/updates.astro, founders.astro
//   Wealspring: wealspring-web src/pages/index.astro and founders.astro,
//               and the Wealspring entry on /updates
// When either app ships or drops something, update this file.

import { WEALSPRING_PREMIUM } from './stripePrices';

export type FeatureGroup = { title: string; items: { t: string; d?: string }[] };

export const WHISP_FEATURES: FeatureGroup[] = [
  {
    title: 'Notice',
    items: [
      { t: 'Log it in seconds', d: 'Signs, symbols, dreams, synchronicities, repeating numbers, coincidences and thoughts.' },
      { t: 'Speak instead of type' },
      { t: 'What you were living', d: 'Journal entries, life events, mood, and your body and nervous-system state.' },
      { t: 'Card Draws from Wealspring', d: 'Kept in their own place in your journal.' },
    ],
  },
  {
    title: 'Understand',
    items: [
      { t: 'Personal reflections', d: 'Read through the beliefs, traditions and frameworks you choose.' },
      { t: 'Dreams, read deeply', d: 'Every dream named, its symbols to explore one by one, and dream art.' },
      { t: 'Astrology, three ways', d: 'Western, Vedic and Chinese, each read from your birth.' },
      { t: 'Sacred tools', d: 'Tarot, Runes, I Ching, Chakras, Golden Ratio and the Five Phases.' },
      { t: 'Scripture, prayers and contemplations', d: 'Scripture in your language; intentions framed as prayers if that is your tradition.' },
      { t: 'Shadow, parts and archetype work', d: 'One question at a time.' },
      { t: 'A daily moon-and-energy card' },
    ],
  },
  {
    title: 'See what connects',
    items: [
      { t: 'Pattern Stories', d: 'When something truly repeats, and only then.' },
      { t: 'Correlations and recurring themes' },
      { t: 'Daily, weekly, monthly and yearly Weaves', d: 'A written reflection that draws your signs, dreams and entries into one picture. The yearly one arrives once you’ve logged for a year.' },
      { t: 'Places', d: 'Your signs on a map, from the whole world down to around home. Only you can see it.' },
      { t: 'Your history with a symbol', d: 'Everywhere it has appeared, further back than 90 days.' },
    ],
  },
  {
    title: 'Keep and carry',
    items: [
      { t: 'Keepsakes', d: 'Tap a line Whisp wrote for you to keep it.' },
      { t: 'Intentions, Vision Boards and affirmations' },
      { t: 'Share a reflection, or just a line' },
      { t: 'Private entries, behind a lock' },
    ],
  },
];

export const WEALSPRING_FEATURES: FeatureGroup[] = [
  {
    title: 'Draw',
    items: [
      { t: 'Bring a question. Draw a card.', d: 'Any question, or none at all.' },
      { t: 'Decks from many traditions', d: 'Each read in its own tradition’s voice, upright or reversed.' },
      { t: 'Free decks for everyone', d: 'Rider–Waite Tarot, Zodiac & Astrology, Archetypes, Jungian Psychology, Catholic Saints and Hindu Deities.' },
    ],
  },
  {
    title: 'Read',
    items: [
      { t: 'A reading that knows your question', d: 'Not a page from a book. A reading for what you asked, and you can answer back.' },
      { t: 'Your journal', d: 'Every question is kept, so you can see what you’ve been carrying, and how it changes.' },
    ],
  },
  {
    title: 'Send it home',
    items: [
      { t: 'Save to Whisp in one tap', d: 'The deck, whether it came reversed, what was on your mind, and the reading, kept as written.' },
      { t: 'Separate by design', d: 'Wealspring has its own account. Only the cards you send cross over.' },
    ],
  },
  {
    title: 'With the founder bundle',
    items: [
      { t: 'As many readings as you need', d: 'Within fair use.' },
      { t: 'Every premium deck and expansion', d: `${WEALSPRING_PREMIUM.decks} decks and ${WEALSPRING_PREMIUM.expansions} expansions, ${WEALSPRING_PREMIUM.cards} cards.` },
      { t: 'Your founders price, kept', d: 'For as long as you stay subscribed.' },
    ],
  },
];

// The three things each app leads with on /bundle, so the section can be
// scanned at a glance; the full lists open below them. Picked by title from
// the lists above, so the wording stays in one place.
const pick = (groups: FeatureGroup[], titles: string[]) =>
  titles.map((title) => {
    const item = groups.flatMap((g) => g.items).find((i) => i.t === title);
    if (!item) throw new Error(`bundleFeatures: no feature titled "${title}"`);
    return item;
  });

export const WHISP_HIGHLIGHTS = pick(WHISP_FEATURES, [
  'Personal reflections',
  'Pattern Stories',
  'Dreams, read deeply',
]);
export const WEALSPRING_HIGHLIGHTS = pick(WEALSPRING_FEATURES, [
  'A reading that knows your question',
  'Every premium deck and expansion',
  'Save to Whisp in one tap',
]);

export const featureCount = (groups: FeatureGroup[]) => groups.reduce((n, g) => n + g.items.length, 0);

