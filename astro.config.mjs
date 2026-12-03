import { defineConfig } from 'astro/config';
import netlify from '@astrojs/netlify';
import fs from 'node:fs';

// Campaign landing pages (src/lib/campaign.ts) render a screenshot slot only
// when its file exists. Checked here, at build time, so the answer is baked
// into server-rendered pages too (public/ isn't shipped to the function).
const campaignDir = new URL('./public/images/campaign/', import.meta.url);
const campaignImages = fs.existsSync(campaignDir) ? fs.readdirSync(campaignDir) : [];

export default defineConfig({
  output: 'hybrid',
  adapter: netlify(),
  site: 'https://getwhisp.app',
  vite: {
    define: {
      __CAMPAIGN_IMAGES__: JSON.stringify(campaignImages),
    },
  },
});
