// Shared Markdown renderer options.
//
// A document stays readable as Markdown outside the site, so media is expressed with standard
// Markdown links and converted here rather than stored in a frontmatter field only the site reads.
import type { SatteriMarkdownProcessorOptions } from '@astrojs/markdown-satteri';

const VIDEO_URL = /\.(?:mp4|m4v|webm|ogv|mov)(?:[?#].*)?$/i;
const IMAGE_URL = /\.(?:apng|avif|bmp|gif|ico|jfif|jpe?g|png|svg|webp)(?:[?#].*)?$/i;
const AUDIO_URL = /\.(?:aac|flac|m4a|mp3|oga|ogg|opus|wav|weba)(?:[?#].*)?$/i;

type MediaKind = 'video' | 'image' | 'audio';

type HastNode = {
  type: string;
  tagName?: string;
  properties?: Record<string, unknown>;
  children?: HastNode[];
  value?: string;
};

function mediaKind(url: string): MediaKind | undefined {
  const value = url.trim();
  if (VIDEO_URL.test(value)) return 'video';
  if (IMAGE_URL.test(value)) return 'image';
  if (AUDIO_URL.test(value)) return 'audio';
  return undefined;
}

const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Remove the first standalone Markdown paragraph linking the video the page player already shows. */
export function stripVideoLink(source: string, url: string): string {
  const dest = escapeRegExp(url);
  const paragraph = new RegExp(
    String.raw`^[ \t]*(?:\[!\[[^\]]*\]\([^)\s]+\)[^\]]*\]|!?\[[^\]]*\])\(${dest}\)[ \t]*$`,
    'm',
  );
  return source.replace(paragraph, '').replace(/\n{3,}/g, '\n\n').trimStart();
}

function stringProperty(node: HastNode | undefined, name: string): string {
  const value = node?.properties?.[name];
  return typeof value === 'string' ? value.trim() : '';
}

function textOf(node: HastNode): string {
  if (node.type === 'text') return node.value ?? '';
  return (node.children ?? []).map(textOf).join('');
}

function tidyText(value: string): string {
  return value.replace(/\s+/g, ' ').trim();
}

function mediaFigure(kind: MediaKind, media: HastNode, caption: string): HastNode {
  const children: HastNode[] = [media];
  if (caption) {
    children.push({
      type: 'element',
      tagName: 'figcaption',
      properties: {},
      children: [{ type: 'text', value: caption }],
    });
  }
  return {
    type: 'element',
    tagName: 'figure',
    properties: { className: [kind] },
    children,
  };
}

function videoFigure(src: string, poster: string, caption: string, label: string): HastNode {
  const properties: Record<string, unknown> = {
    controls: true,
    playsInline: true,
    preload: 'metadata',
    src,
  };
  if (poster) properties.poster = poster;
  if (label) properties['aria-label'] = label;
  return mediaFigure('video', { type: 'element', tagName: 'video', properties, children: [] }, caption);
}

function audioFigure(src: string, caption: string, label: string): HastNode {
  const properties: Record<string, unknown> = {
    controls: true,
    preload: 'metadata',
    src,
  };
  if (label) properties['aria-label'] = label;
  return mediaFigure('audio', { type: 'element', tagName: 'audio', properties, children: [] }, caption);
}

function imageFigure(src: string, alt: string, caption: string): HastNode {
  const properties: Record<string, unknown> = { src };
  if (alt) properties.alt = alt;
  return mediaFigure('image', { type: 'element', tagName: 'img', properties, children: [] }, caption);
}

export const markdownOptions: SatteriMarkdownProcessorOptions = {
  hastPlugins: [
    {
      name: 'media-link',
      element: {
        filter: ['p'],
        visit(node, _ctx) {
          const children = (node.children as HastNode[]).filter(
            (child) => !(child.type === 'text' && (child.value ?? '').trim() === ''),
          );
          if (children.length !== 1) return;

          const child = children[0]!;
          if (child.type !== 'element') return;

          if (child.tagName === 'img') {
            const src = stringProperty(child, 'src');
            const kind = mediaKind(src);
            const alt = tidyText(stringProperty(child, 'alt'));
            if (kind === 'video') return videoFigure(src, '', alt, alt);
            if (kind === 'audio') return audioFigure(src, alt, alt);
            return;
          }

          if (child.tagName !== 'a') return;
          const href = stringProperty(child, 'href');
          const kind = mediaKind(href);
          if (!kind) return;

          const contents = child.children ?? [];
          const image = contents.find((item) => item.type === 'element' && item.tagName === 'img');
          const text = contents
            .filter((item) => item !== image)
            .map(textOf)
            .join('');
          const innerSrc = stringProperty(image, 'src');
          const alt = tidyText(stringProperty(image, 'alt'));
          const rawCaption = tidyText(text);
          const caption = rawCaption === href ? '' : rawCaption;
          const label = alt || caption;

          if (kind === 'video') return videoFigure(href, innerSrc, caption, label);
          if (kind === 'image') {
            const imageCaption = caption || (image ? '' : alt);
            return imageFigure(href, alt || caption, imageCaption);
          }
          return audioFigure(href, caption || (image ? '' : alt), label);
        },
      },
    },
  ],
};
