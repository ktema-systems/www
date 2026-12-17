/**
 * The proofs page states a matrix, a list of cases, and the link between them. A build can drop a
 * record, move an anchor, or count a cell from one source and draw the list from another, and each
 * of those ships a page that reads as a claim. The assertions below are the page's own arithmetic:
 * the number on a cell is the number of rows its link reveals, and every link resolves in the build.
 *
 * They read `hub-dist`, so the build comes first: `npm run build:hub && npm run test:hub`.
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const DIST = join(ROOT, 'hub-dist');
const PROOFS = join(DIST, 'proofs', 'index.html');

const attribute = (attrs, name) => new RegExp(`\\b${name}="([^"]*)"`).exec(attrs)?.[1] ?? null;

/** A file or a directory index at a site path, which is how a static host answers it. */
const resolves = (path) => {
  const file = join(DIST, path);
  if (!existsSync(file)) return false;
  return statSync(file).isDirectory() ? existsSync(join(file, 'index.html')) : true;
};

const html = existsSync(PROOFS) ? readFileSync(PROOFS, 'utf8') : '';
const skip = html ? false : 'hub-dist/proofs/index.html is missing';

// A suite that skipped itself on a missing build would pass a gate with nothing in it, so the build is
// asserted before anything reads it and the suites below stay skipped only after that has failed.
test('the build is present', () => {
  assert.ok(html, 'hub-dist/proofs/index.html is missing: run npm run build:hub first');
  assert.ok(existsSync(join(DIST, 'pages.json')), 'hub-dist/pages.json is missing: run npm run build:hub first');
});

/** A cell's mark: the anchor that opens a case, or the list narrowed to the cell's cases. */
const cells = [...html.matchAll(/<a\b([^>]*\bclass="lattice__link"[^>]*)>([\s\S]*?)<\/a>/g)].map(
  ([, attrs, inner]) => ({
    href: attribute(attrs, 'href'),
    kind: attribute(attrs, 'data-cell-kind'),
    part: attribute(attrs, 'data-cell-part'),
    count: Number(/<span class="lattice__case"[^>]*>(\d+)<\/span>/.exec(inner)?.[1] ?? 0),
  }),
);

const records = [...html.matchAll(/<li\b([^>]*\bclass="record"[^>]*)>/g)].map(([, attrs]) => ({
  id: attribute(attrs, 'id'),
  cited: (attribute(attrs, 'data-cited') ?? '').split(' ').filter(Boolean),
}));

const options = (name) =>
  [...html.matchAll(new RegExp(`<select ${name}\\b[^>]*>([\\s\\S]*?)</select>`, 'g'))]
    .flatMap(([, body]) => [...body.matchAll(/<option value="([^"]*)"/g)].map(([, value]) => value))
    .filter((value) => value !== 'all');

describe('proofs page', { skip }, () => {
  test('the matrix draws cells and the list draws cases', () => {
    assert.ok(cells.length > 0, 'the proofs page draws no cell');
    assert.ok(records.length > 0, 'the proofs page lists no case');
    assert.equal(new Set(records.map((record) => record.id)).size, records.length, 'two cases share an anchor');
  });

  test('a cell states how many cases its link reveals', () => {
    const several = cells.filter((cell) => cell.kind !== null);
    assert.ok(several.length > 0, 'no cell carries more than one case');
    for (const cell of several) {
      const pair = `${cell.part}:${cell.kind}`;
      const stated = records.filter((record) => record.cited.includes(pair)).length;
      assert.equal(cell.count, stated, `${pair} states ${cell.count} cases and its link reveals ${stated}`);
      assert.equal(cell.href, '#cases', `${pair} states ${cell.count} cases and opens ${cell.href}`);
    }
  });

  test('a cell with one case opens that case, not the list', () => {
    for (const cell of cells.filter((one) => one.kind === null)) {
      assert.notEqual(cell.href, '#cases', 'a cell with a single case opens the list');
      assert.ok(cell.href, 'a cell with a single case opens nothing');
    }
  });

  test('every case is cited for a cell the filters can name', () => {
    const kinds = options('data-record-kind');
    const parts = options('data-record-part');
    for (const record of records) {
      assert.ok(record.cited.length > 0, `${record.id} is listed and cited for nothing`);
      for (const token of record.cited) {
        const [part, kind] = token.split(':');
        assert.match(token, /^[a-z0-9-]+:[a-z]+$/, `${record.id} cites ${token}`);
        assert.ok(parts.includes(part), `${record.id} cites ${part} and the part filter does not name it`);
        assert.ok(kinds.includes(kind), `${record.id} cites ${kind} and the kind filter does not name it`);
      }
    }
  });

  test('the list is a target and carries its filters', () => {
    assert.match(html, /<h2[^>]*id="cases"/, 'the list has no anchor to open');
    for (const filter of ['data-record-platform', 'data-record-part', 'data-record-kind']) {
      assert.ok(options(filter).length > 0, `${filter} names nothing to choose`);
    }
  });

  test('a dirty revision is labelled dev', () => {
    const revisions = [...html.matchAll(/<dt[^>]*>Revision<\/dt><dd[^>]*><code[^>]*>([^<]*)<\/code>/g)].map(
      ([, value]) => value,
    );
    assert.ok(revisions.length > 0, 'the proofs page states no revision');
    assert.ok(revisions.some((revision) => revision.endsWith('-dev')), 'no dirty revision is labelled dev');
    for (const revision of revisions) {
      assert.doesNotMatch(revision, /\+$|\bdirty\b/i, `${revision} still marks a dirty tree`);
    }
  });

  test('every cell link resolves in the build', () => {
    for (const cell of cells) {
      const { href } = cell;
      assert.ok(href, 'a cell draws a link with no address');
      if (href.startsWith('#')) {
        assert.ok(html.includes(`id="${href.slice(1)}"`), `${href} names nothing on the page`);
      } else if (href.startsWith('/')) {
        assert.ok(resolves(href.split(/[?#]/)[0]), `${href} is not in the build`);
      } else {
        assert.match(href, /^https?:\/\//, `${href} is neither a page anchor, a site path, nor a URL`);
      }
    }
  });
});

describe('build', { skip }, () => {
  const manifest = existsSync(join(DIST, 'pages.json'))
    ? JSON.parse(readFileSync(join(DIST, 'pages.json'), 'utf8'))
    : null;

  test('the export is the one the site was built from', () => {
    assert.ok(manifest, 'hub-dist/pages.json is missing');
    assert.match(manifest.digest ?? '', /^sha256:[0-9a-f]{64}$/, 'the build states no export digest');
    assert.ok(Array.isArray(manifest.pages) && manifest.pages.length > 0, 'the build names no page');
  });

  test('every page the build names is a page the build wrote', () => {
    for (const page of manifest.pages) {
      assert.match(page.url, /^\//, `${page.id} has no site path`);
      assert.ok(resolves(page.url), `${page.id} is named and ${page.url} is not in the build`);
    }
  });

  test('the text surfaces a reader and an agent read are written', () => {
    for (const file of ['index.html', 'index.md', 'llms.txt', 'proofs/index.html']) {
      const path = join(DIST, file);
      assert.ok(existsSync(path), `${file} is missing`);
      assert.ok(readFileSync(path, 'utf8').trim().length > 0, `${file} is empty`);
    }
  });
});
