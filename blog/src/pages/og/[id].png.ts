// A post's share card, rasterised at build time to the 1200 by 675 PNG social crawlers read.
// A post with a still uses it; a post without one gets a card drawn from its text.
import type { APIRoute } from 'astro';
import sharp from 'sharp';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { getPosts } from '../../data/source';

interface Props {
  source?: string;
  title: string;
  description: string;
  date?: string;
}

export async function getStaticPaths() {
  const posts = await getPosts();
  return posts.map((post) => ({
    params: { id: post.id },
    props: post.poster
      ? { source: post.poster, title: post.title, description: post.description, date: post.date }
      : { title: post.title, description: post.description, date: post.date },
  }));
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

const escapeXml = (text: string) =>
  text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

function wrap(text: string, limit: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const next = line ? `${line} ${word}` : word;
    if (line && next.length > limit) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function cardSvg(title: string, description: string, date?: string): string {
  const titleLines = wrap(title, 26);
  const titleTop = 226;
  const titleStep = 70;
  const ruleY = titleTop + (titleLines.length - 1) * titleStep + 36;
  const descriptionTop = ruleY + 48;
  const descriptionWrap = wrap(description, 68);
  const maxDescriptionLines = Math.min(4, Math.max(1, Math.floor((580 - descriptionTop) / 36) + 1));
  const descriptionLines = descriptionWrap.slice(0, maxDescriptionLines);
  if (descriptionWrap.length > descriptionLines.length) {
    const last = descriptionLines[descriptionLines.length - 1] ?? '';
    descriptionLines[descriptionLines.length - 1] = `${last.replace(/\s+\S*$/, '') || last}...`;
  }
  const titleText = titleLines
    .map(
      (line, index) =>
        `<text x="72" y="${titleTop + index * titleStep}" font-family="Archivo, ui-sans-serif, system-ui, sans-serif" font-size="64" font-weight="600" fill="#faf9f7">${escapeXml(line)}</text>`,
    )
    .join('\n  ');
  const descriptionText = descriptionLines
    .map(
      (line, index) =>
        `<text x="72" y="${descriptionTop + index * 36}" font-family="Archivo, ui-sans-serif, system-ui, sans-serif" font-size="26" fill="#bebdbb">${escapeXml(line)}</text>`,
    )
    .join('\n  ');
  const dateText = date
    ? `<text x="1128" y="104" text-anchor="end" font-family="IBM Plex Mono, ui-monospace, monospace" font-size="18" letter-spacing="1.4" fill="#6f6e6c">${escapeXml(date)}</text>`
    : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="675" viewBox="0 0 1200 675">
  <rect width="1200" height="675" fill="#131210"/>
  <text x="72" y="104" font-family="IBM Plex Mono, ui-monospace, monospace" font-size="18" letter-spacing="2.4" fill="#a3a2a0">KTEMA SYSTEMS</text>
  ${dateText}
  ${titleText}
  <line x1="72" y1="${ruleY}" x2="144" y2="${ruleY}" stroke="#6792c8" stroke-width="4"/>
  ${descriptionText}
  <text x="72" y="620" font-family="IBM Plex Mono, ui-monospace, monospace" font-size="17" fill="#6f6e6c">blog.ktema.systems</text>
</svg>`;
}

export const GET: APIRoute = async ({ props }) => {
  const { source, title, description, date } = props as Props;
  const image = source ? await readPublic(source) : Buffer.from(cardSvg(title, description, date));
  const png = await sharp(image).resize(1200, 675, { fit: 'cover' }).png().toBuffer();
  return new Response(new Uint8Array(png), {
    headers: { 'content-type': 'image/png' },
  });
};
