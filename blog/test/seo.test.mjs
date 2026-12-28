// Per-post SEO is part of the build: every post carries its own title, description,
// canonical address, share card, article metadata, and BlogPosting node.
//
// The checks read the built site, so a post missing any of them fails `./run.sh --verify`.
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const DIST = join(ROOT, 'blog-dist');
const POSTS = join(ROOT, 'blog/src/posts');
const ORIGIN = 'https://blog.ktema.systems';
const FALLBACK_DESCRIPTION =
  'Writing from Ktema Systems: the work behind the corpus, the stack, and the measurements it records.';

const decode = (text) =>
  text
    .replace(/&amp;/g, '&')
    .replace(/&#39;|&#x27;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#(\d+);/g, (_, value) => String.fromCodePoint(Number(value)))
    .replace(/&#x([0-9a-f]+);/gi, (_, value) => String.fromCodePoint(parseInt(value, 16)));

const attr = (tag, name) => new RegExp(`\\s${name}="([^"]*)"`).exec(tag)?.[1] ?? null;

const headOf = (html) => html.slice(0, html.indexOf('</head>'));

const titleOf = (head) => decode(/<title>([\s\S]*?)<\/title>/.exec(head)?.[1] ?? '');

const meta = (head, name) => {
  const tag = [...head.matchAll(/<meta\b[^>]*>/gi)]
    .map((match) => match[0])
    .find((candidate) => attr(candidate, 'name') === name || attr(candidate, 'property') === name);
  return tag ? decode(attr(tag, 'content') ?? '') : null;
};

const canonicalOf = (head) => {
  const tag = [...head.matchAll(/<link\b[^>]*>/gi)]
    .map((match) => match[0])
    .find((candidate) => attr(candidate, 'rel') === 'canonical');
  return tag ? attr(tag, 'href') : null;
};

const alternateMarkdownOf = (head) => {
  const tag = [...head.matchAll(/<link\b[^>]*>/gi)]
    .map((match) => match[0])
    .find((candidate) => attr(candidate, 'rel') === 'alternate' && attr(candidate, 'type') === 'text/markdown');
  return tag ? attr(tag, 'href') : null;
};

const structuredDataOf = (head) => {
  const match = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(head);
  assert.ok(match, 'the page carries no JSON-LD script');
  return JSON.parse(match[1]);
};

function frontmatter(source, path) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(source);
  assert.ok(match, `${path} has no frontmatter`);
  const data = {};
  let key = null;
  let block = false;
  for (const raw of match[1].split(/\r?\n/)) {
    if (block && /^\s+/.test(raw)) {
      if (key) data[key] = data[key] ? `${data[key]} ${raw.trim()}` : raw.trim();
      continue;
    }
    const entry = /^([A-Za-z0-9_-]+):\s*(.*)$/.exec(raw);
    if (!entry) continue;
    key = entry[1];
    block = false;
    let value = entry[2].trim();
    if (value === '>-' || value === '>' || value === '|') {
      data[key] = '';
      block = true;
      continue;
    }
    if (value.startsWith('"') && value.endsWith('"')) {
      value = value.slice(1, -1).replace(/\\"/g, '"').replace(/\\\\/g, '\\');
    } else if (value.startsWith("'") && value.endsWith("'")) {
      value = value.slice(1, -1).replace(/''/g, "'");
    }
    data[key] = value;
  }
  return data;
}

const posts = readdirSync(POSTS)
  .filter((name) => name.endsWith('.md'))
  .sort()
  .map((file) => {
    const id = file.replace(/\.md$/, '');
    const source = readFileSync(join(POSTS, file), 'utf8');
    return { id, file, data: frontmatter(source, `blog/src/posts/${file}`) };
  });

const built = existsSync(join(DIST, 'index.html'));
const skip = built ? false : 'blog-dist/index.html is missing: run npm run build:blog first';

test('the blog build is present', () => {
  assert.ok(built, 'blog-dist/index.html is missing: run npm run build:blog first');
});

describe('blog SEO', { skip }, () => {
  test('every post declares its own title, description, and date', () => {
    assert.ok(posts.length > 0, 'no post was found in blog/src/posts');
    for (const { file, data } of posts) {
      assert.ok(typeof data.title === 'string' && data.title.trim(), `${file} has no title`);
      assert.ok(typeof data.description === 'string' && data.description.trim(), `${file} has no description`);
      assert.match(data.date ?? '', /^\d{4}-\d{2}-\d{2}$/, `${file} has no date`);
      if (data.poster) {
        assert.ok(
          typeof data.posterAlt === 'string' && data.posterAlt.trim(),
          `${file} states a poster without posterAlt`,
        );
      }
    }
  });

  test('every post carries its own metadata, share card, and BlogPosting node', () => {
    const images = new Set();
    const sitemap = readFileSync(join(DIST, 'sitemap-0.xml'), 'utf8');
    const llms = readFileSync(join(DIST, 'llms.txt'), 'utf8');
    const organizationId = 'https://ktema.systems/#organization';

    for (const { id, file, data } of posts) {
      const pagePath = join(DIST, id, 'index.html');
      assert.ok(existsSync(pagePath), `${file} has no built page`);
      const head = headOf(readFileSync(pagePath, 'utf8'));
      const canonicalUrl = `${ORIGIN}/${id}/`;
      const pageTitle = `${data.title} | Ktema Systems Blog`;
      const imageUrl = `${ORIGIN}/og/${id}.png`;
      const imageAlt = data.posterAlt || data.title;

      assert.equal(titleOf(head), pageTitle, `${id}: title`);
      assert.equal(meta(head, 'description'), data.description, `${id}: description`);
      assert.equal(canonicalOf(head), canonicalUrl, `${id}: canonical`);
      assert.equal(alternateMarkdownOf(head), `${canonicalUrl}index.md`, `${id}: markdown alternate`);
      assert.equal(meta(head, 'og:type'), 'article', `${id}: og:type`);
      assert.equal(meta(head, 'og:title'), pageTitle, `${id}: og:title`);
      assert.equal(meta(head, 'og:description'), data.description, `${id}: og:description`);
      assert.equal(meta(head, 'og:url'), canonicalUrl, `${id}: og:url`);
      assert.equal(meta(head, 'og:image'), imageUrl, `${id}: og:image`);
      assert.equal(meta(head, 'og:image:type'), 'image/png', `${id}: og:image:type`);
      assert.equal(meta(head, 'og:image:width'), '1200', `${id}: og:image:width`);
      assert.equal(meta(head, 'og:image:height'), '675', `${id}: og:image:height`);
      assert.equal(meta(head, 'og:image:alt'), imageAlt, `${id}: og:image:alt`);
      assert.equal(meta(head, 'article:published_time'), data.date, `${id}: article:published_time`);
      assert.equal(meta(head, 'article:modified_time'), data.date, `${id}: article:modified_time`);
      assert.equal(meta(head, 'twitter:card'), 'summary_large_image', `${id}: twitter:card`);
      assert.equal(meta(head, 'twitter:title'), pageTitle, `${id}: twitter:title`);
      assert.equal(meta(head, 'twitter:description'), data.description, `${id}: twitter:description`);
      assert.equal(meta(head, 'twitter:image'), imageUrl, `${id}: twitter:image`);
      assert.equal(meta(head, 'twitter:image:alt'), imageAlt, `${id}: twitter:image:alt`);

      const ld = structuredDataOf(head);
      assert.equal(ld['@context'], 'https://schema.org', `${id}: JSON-LD context`);
      const graph = ld['@graph'] ?? [];
      assert.ok(
        graph.some((node) => node['@type'] === 'Organization' && node['@id'] === organizationId),
        `${id}: Organization node`,
      );
      assert.ok(
        graph.some((node) => node['@type'] === 'WebSite'),
        `${id}: WebSite node`,
      );
      const article = graph.find((node) => node['@type'] === 'BlogPosting');
      assert.ok(article, `${id}: BlogPosting node`);
      assert.equal(article['@id'], `${canonicalUrl}#article`, `${id}: BlogPosting @id`);
      assert.equal(article.headline, data.title, `${id}: BlogPosting headline`);
      assert.equal(article.description, data.description, `${id}: BlogPosting description`);
      assert.equal(article.datePublished, data.date, `${id}: BlogPosting datePublished`);
      assert.equal(article.dateModified, data.date, `${id}: BlogPosting dateModified`);
      assert.equal(article.image, imageUrl, `${id}: BlogPosting image`);
      assert.equal(article.url, canonicalUrl, `${id}: BlogPosting url`);
      assert.equal(article.mainEntityOfPage?.['@id'], canonicalUrl, `${id}: BlogPosting mainEntityOfPage`);
      assert.equal(article.inLanguage, 'en', `${id}: BlogPosting inLanguage`);
      assert.equal(article.author?.['@id'], organizationId, `${id}: BlogPosting author`);
      assert.equal(article.publisher?.['@id'], organizationId, `${id}: BlogPosting publisher`);
      assert.ok(article.isPartOf?.['@id'], `${id}: BlogPosting isPartOf`);

      const imagePath = join(DIST, new URL(imageUrl).pathname.replace(/^\//, ''));
      assert.ok(existsSync(imagePath), `${id}: share card ${imageUrl} is not in the build`);
      const png = readFileSync(imagePath);
      assert.deepEqual([...png.subarray(0, 4)], [0x89, 0x50, 0x4e, 0x47], `${id}: share card is not a PNG`);
      images.add(imageUrl);

      const markdown = readFileSync(join(DIST, id, 'index.md'), 'utf8');
      assert.ok(markdown.startsWith(`# ${data.title}\n`), `${id}: markdown alternate opens with the title`);
      assert.ok(markdown.includes(canonicalUrl), `${id}: markdown alternate names its address`);
      assert.ok(llms.includes(`${canonicalUrl}index.md`), `${id}: llms.txt links the markdown alternate`);
      assert.ok(sitemap.includes(`<loc>${canonicalUrl}</loc>`), `${id}: sitemap names the page`);
    }

    assert.equal(images.size, posts.length, 'two posts share one share card');
  });

  test('the blog index keeps site-level metadata', () => {
    const head = headOf(readFileSync(join(DIST, 'index.html'), 'utf8'));
    assert.equal(titleOf(head), 'Ktema Systems Blog');
    assert.equal(meta(head, 'description'), FALLBACK_DESCRIPTION);
    assert.equal(canonicalOf(head), `${ORIGIN}/`);
    assert.equal(meta(head, 'og:type'), 'website');
    assert.equal(meta(head, 'og:url'), `${ORIGIN}/`);
    assert.ok(meta(head, 'og:image'), 'the index has no share image');
    assert.equal(meta(head, 'twitter:card'), 'summary_large_image');
    const ld = structuredDataOf(head);
    const types = (ld['@graph'] ?? []).map((node) => node['@type']);
    assert.ok(types.includes('Organization') && types.includes('WebSite'));
  });
});
