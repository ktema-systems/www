// A post's vector still, rasterised at build time so a shared link carries a card the
// social crawlers render. The source SVG stays the blog's own thumbnail.
import type { APIRoute } from 'astro';
import sharp from 'sharp';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { getPosts } from '../../data/source';

interface Props {
  source: string;
}

export async function getStaticPaths() {
  const posts = await getPosts();
  return posts
    .filter((post) => post.poster?.toLowerCase().endsWith('.svg'))
    .map((post) => ({ params: { id: post.id }, props: { source: post.poster! } }));
}

async function readPublic(relative: string): Promise<Buffer> {
  const clean = relative.replace(/^\/+/, '');
  const candidates = [resolve(process.cwd(), 'blog/public', clean), resolve(process.cwd(), 'public', clean)];
  let failure: unknown;
  for (const path of candidates) {
    try {
      return await readFile(path);
    } catch (error) {
      failure = error;
    }
  }
  throw failure;
}

export const GET: APIRoute = async ({ props }) => {
  const { source } = props as Props;
  const svg = await readPublic(source);
  const png = await sharp(svg).resize(1200, 675).png().toBuffer();
  return new Response(new Uint8Array(png), {
    headers: { 'content-type': 'image/png' },
  });
};
