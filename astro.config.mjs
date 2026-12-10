// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { satteri } from '@astrojs/markdown-satteri';
import basePath from './integrations/base-path.mjs';

// https://astro.build/config
export default defineConfig({
  site: 'https://athensconservancy.org',
  // WordPress served every URL with a trailing slash; keep URLs identical.
  trailingSlash: 'always',
  build: { format: 'directory' },
  // BASE_PATH is set only when hosting under a sub-path (GitHub Pages' default URL).
  integrations: [sitemap(), basePath(process.env.BASE_PATH ?? '')],
  markdown: {
    // Post/page bodies are WordPress block HTML; don't let markdown touch punctuation.
    processor: satteri({ features: { smartPunctuation: false } }),
    syntaxHighlight: false,
  },
  // Old WordPress URLs that moved.
  redirects: {
    '/preserves/': '/explore/preserves/',
    '/preserves-map/': '/explore/preserves-map/',
    // Old links in post bodies that WordPress resolved by guessing the slug.
    '/winner-woods/': '/winner-woods-celebration-planned-for-october-12/',
    '/selinde-roosenburg-memorial-fund/': '/selinde-roosenburg-memorial-fund-established/',
    '/deep-hollow-dark-skies/': '/preserve/deep-hollow-dark-skies-preserve/',
    '/canaan-preserve/': '/preserve/canaan-preserve/',
    '/bluebell-preserve/': '/preserve/bluebell-preserve/',
    '/peach-preserve/': '/preserve/peach-preserve/',
  },
});
