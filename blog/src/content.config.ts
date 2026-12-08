// The posts the blog renders.
//
// Astro reads the frontmatter and hands a page the body as Markdown. There is no schema here on purpose: a post that does
// not fit is a post a person is in the middle of writing, so it is repaired where it can be repaired and left out where
// it cannot, with its path printed. `lib/site/documents.ts` is where that happens.
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';

export const collections = {
  posts: defineCollection({
    loader: glob({ pattern: '**/*.md', base: './src/posts' }),
  }),
};
