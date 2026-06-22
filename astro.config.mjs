import { defineConfig } from 'astro/config';
import preact from '@astrojs/preact';
import sitemap from '@astrojs/sitemap';

// https://astro.build/config
// NOTE: if you rename the Netlify site, update `site` to the new URL so the
// canonical URL, sitemap, and social share image resolve to absolute URLs.
export default defineConfig({
  site: 'https://freedomclock-by-saumya.netlify.app',
  integrations: [preact(), sitemap()],
  build: { inlineStylesheets: 'auto' },
});
