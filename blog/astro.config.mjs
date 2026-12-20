// The blog's own Astro root. It is built with `astro build --root blog`, so everything here is relative to this
// directory: the pages under ./src, the files under ./public, and the artifact written beside it.
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { llmsTxt } from '../packages/astro-llms/index.mjs';
import { astroLint } from '../tools/astro-lint.mjs';

export default defineConfig({
  // The blog is published at its own address, and it is what its canonical links and sitemap are built from.
  site: 'https://blog.ktema.systems',
  outDir: '../blog-dist',
  integrations: [
    // The index and the markdown pages are text rather than pages, so they stay out of the sitemap.
    sitemap({ filter: (page) => !page.endsWith('.txt') }),
    // The index at /llms.txt, and a markdown version of every page beside it.
    llmsTxt({
      title: 'Ktema Systems Blog',
      summary: 'Writing from Ktema Systems: the work behind the corpus, the stack, and the measurements it records.',
      titleSuffix: ' | Ktema Systems Blog',
      links: [
        '- [Ktema Systems](https://ktema.systems/): the company this blog writes from',
        '- [Corpus Hub](https://hub.ktema.systems/): the demonstrations and measurements the writing refers to',
        '- [Documentation](https://docs.ktema.systems)',
        '- [Email](mailto:demo@ktema.systems)',
      ],
    }),
  ],
  // The toolbar is a development overlay, so it sits over the bottom of every page. What is being looked at is the
  // page, so it is off.
  devToolbar: { enabled: false },
  vite: {
    plugins: [astroLint()],
    server: {
      // The shared sheet and the shared components live one level up, outside this root, so the dev server has to be
      // told they exist.
      fs: { allow: ['..'] },
    },
  },
});
