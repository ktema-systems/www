// @ts-check
// The homepage's own Astro root. It is built with `astro build --root home`, so everything here is relative to this
// directory: the pages under ./src/pages, the files under ./public, and the artifact written beside it.
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { llmsTxt } from '../packages/astro-llms/index.mjs';
import { astroLint } from '../tools/astro-lint.mjs';
import { references, summary } from './src/corpus';

// `site` is what every canonical, og:url and sitemap entry is built from, so it is the address the site is published at.
export default defineConfig({
  site: 'https://ktema.systems',
  outDir: '../dist',
  integrations: [
    // A page that is reachable but deliberately unlisted carries noindex, so it is kept
    // out of the sitemap rather than offered to a crawler twice. The corpus is text rather
    // than a page, so it is left out of the sitemap too.
    sitemap({ filter: (page) => !page.includes('/one-space') && !page.endsWith('.txt') }),
    // The index at /llms.txt, and a markdown version of every page beside it.
    llmsTxt({ title: 'Ktema Systems', summary, exclude: ['/one-space'], links: references }),
  ],
  vite: {
    plugins: [astroLint()],
    server: {
      // The shared sheet lives one level up, outside this root, so the dev server has to be told it exists.
      fs: { allow: ['..'] },
    },
  },
});
