// The one file that knows this build.
//
// Astro parses the posts and hands them over as plain entries. Everything that decides what a post is and what happens to
// one that does not fit lives beside this file with no import from Astro, so another build can hand the same documents
// over and draw the blog.
import { getCollection } from 'astro:content';
import { type SourceEntry } from '../../../lib/site/documents';
import { buildPosts, type BlogPost } from './posts';

function pathOf(id: string, filePath: string | undefined): string {
  const path = filePath ?? `src/posts/${id}.md`;
  return path.startsWith('blog/') ? path : `blog/${path}`;
}

async function read(): Promise<SourceEntry[]> {
  const entries = await getCollection('posts');
  return entries.map((entry) => ({
    id: entry.id,
    path: pathOf(entry.id, entry.filePath),
    data: entry.data,
    body: entry.body,
  }));
}

/** Every post, newest first. */
export async function getPosts(): Promise<BlogPost[]> {
  return buildPosts(await read());
}
