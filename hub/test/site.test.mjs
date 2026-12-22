/**
 * The proofs page states a matrix, a list of cases, and the link between them. A build can drop a
 * record, move an anchor, or count a cell from one source and draw the list from another, and each
 * of those ships a page that reads as a claim. The assertions below are the page's own arithmetic:
 * the number on a cell is the number of rows its link reveals, and every link resolves in the build.
 * The group header, kind columns, definitions, cell states, titles, and legend are checked against
 * the exported snapshot, so the page cannot carry a vocabulary of its own.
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
const sphereSource = /<script[^>]*id="sphere-cells"[^>]*>([\s\S]*?)<\/script>/.exec(html)?.[1] ?? 'null';
const sphere = (() => {
  try {
    return JSON.parse(sphereSource);
  } catch {
    return null;
  }
})();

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

const options = (name) =>
  [...html.matchAll(new RegExp(`<select ${name}\\b[^>]*>([\\s\\S]*?)</select>`, 'g'))]
    .flatMap(([, body]) => [...body.matchAll(/<option value="([^"]*)"/g)].map(([, value]) => value))
    .filter((value) => value !== 'all');

const SNAPSHOT = join(ROOT, 'hub', 'src', 'data', 'corpus.json');
const snapshot = existsSync(SNAPSHOT) ? JSON.parse(readFileSync(SNAPSHOT, 'utf8')) : null;
const coverage = snapshot?.coverage ?? null;

const decode = (text) =>
  text
    .replace(/&amp;/g, '&')
    .replace(/&#39;|&#x27;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');

/** Visible text of a rendered fragment, with tags removed and whitespace collapsed. */
const textOf = (fragment) => decode(fragment.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();

/** The case rows: each case's anchor, cited cells, tag layers, and rendered fact pairs. */
const records = [...html.matchAll(/<li\b([^>]*\bclass="record"[^>]*)>([\s\S]*?)<\/li>/g)].map(
  ([, attrs, inner]) => ({
    id: attribute(attrs, 'id'),
    cited: (attribute(attrs, 'data-cited') ?? '').split(' ').filter(Boolean),
    surfaces: (attribute(attrs, 'data-surfaces') ?? '').split(' ').filter(Boolean),
    basis: (attribute(attrs, 'data-basis') ?? '').split(' ').filter(Boolean),
    facts: Object.fromEntries(
      [...inner.matchAll(/<dt[^>]*>([\s\S]*?)<\/dt>\s*<dd[^>]*>([\s\S]*?)<\/dd>/g)].map((match) => [
        textOf(match[1]),
        textOf(match[2]),
      ]),
    ),
  }),
);

const evidenceKinds = (coverage?.kinds ?? []).filter((kind) => kind.key !== 'pkg');
const aggregatedKinds = evidenceKinds.filter((kind) => kind.tier !== 'stated');
const expectedGroups = (coverage?.groups ?? [])
  .map((group) => ({
    label: group.label,
    kinds: aggregatedKinds.filter((kind) => kind.group === group.key),
  }))
  .filter((group) => group.kinds.length > 0);
const stateByKey = new Map((coverage?.states ?? []).map((state) => [state.key, state]));
const withNote = (label, note) => (note ? `${label}, ${note}` : label);
const stateText = (cell) => {
  if (cell.state === 'established') {
    return cell.provisional
      ? withNote(coverage.provisional.label, coverage.provisional.note)
      : withNote(stateByKey.get('established').label, stateByKey.get('established').note);
  }
  const state = stateByKey.get(cell.state);
  return withNote(state?.label ?? cell.state, state?.note);
};

const SURFACE_LABELS = {
  abi: 'ABI',
  cli: 'CLI',
  ui: 'UI',
};
const BASIS_LABELS = {
  reference: 'Ref',
  gate: 'Gate',
};
const surfaceTokens = Object.keys(SURFACE_LABELS);
const basisTokens = Object.keys(BASIS_LABELS);
const anchorOf = (key) =>
  `record-${key.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')}`;

const thead = /<thead[^>]*>([\s\S]*?)<\/thead>/.exec(html)?.[1] ?? '';
const headerRows = [...thead.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)].map((match) => match[1]);
const groupHeaders = [...(headerRows[0] ?? '').matchAll(/<th([^>]*)>([\s\S]*?)<\/th>/g)]
  .filter((match) => /scope="colgroup"/.test(match[1]))
  .map((match) => ({
    label: textOf(match[2]),
    span: Number(/colspan="(\d+)"/.exec(match[1])?.[1] ?? 0),
  }));
const kindHeaders = [...(headerRows[1] ?? '').matchAll(/<th([^>]*)>([\s\S]*?)<\/th>/g)].map((match) => ({
  label: textOf(match[2]),
}));
const definitionsList = /<dl[^>]*class="kinds"[^>]*>([\s\S]*?)<\/dl>/.exec(html)?.[1] ?? '';
const definitions = [...definitionsList.matchAll(/<div([^>]*\bclass="kind-cell"[^>]*)>([\s\S]*?)<\/div>/g)].map(
  (match) => {
    const attrs = match[1];
    const inner = match[2];
    const dt = /<dt[^>]*>([\s\S]*?)<\/dt>/.exec(inner)?.[1] ?? '';
    const dd = /<dd[^>]*>([\s\S]*?)<\/dd>/.exec(inner)?.[1] ?? '';
    return {
      label: textOf(dt.replace(/<span class="lattice__tier[^>]*>[\s\S]*?<\/span>/, '')),
      stated: /class="lattice__tier\b/.test(dt),
      verdict: textOf(/<span class="kind-verdict"[^>]*>([\s\S]*?)<\/span>/.exec(dd)?.[1] ?? ''),
      detail: textOf(dd),
      description: textOf(decode(attribute(attrs, 'data-description') ?? '')),
    };
  },
);
const marksList = /<ul[^>]*class="marks"[^>]*>([\s\S]*?)<\/ul>/.exec(html)?.[1] ?? '';
const legend = [...marksList.matchAll(/<li[^>]*>([\s\S]*?)<\/li>/g)].map((match) => textOf(match[1]));
const partRows = [...html.matchAll(/<tr id="part-([^"]+)"[^>]*>([\s\S]*?)<\/tr>/g)].map((match) => ({
  id: match[1],
  note: textOf(/<span class="lattice__note"[^>]*>([\s\S]*?)<\/span>/.exec(match[2])?.[1] ?? ''),
  cells: [...match[2].matchAll(/<td([^>]*)>/g)]
    .filter((td) => /class="lattice__cell\b/.test(td[1]))
    .map((td) => ({
      state: attribute(td[1], 'data-state'),
      title: decode(attribute(td[1], 'title') ?? ''),
    })),
}));

describe('proofs page', { skip }, () => {
  test('the matrix draws cells and the list draws cases', () => {
    assert.ok(cells.length > 0, 'the proofs page draws no cell');
    assert.ok(records.length > 0, 'the proofs page lists no case');
    assert.equal(new Set(records.map((record) => record.id)).size, records.length, 'two cases share an anchor');
  });

  test('the case list is ordered newest first', () => {
    assert.ok(snapshot, 'hub/src/data/corpus.json is missing: run npm run corpus:sync');
    const byAnchor = new Map((snapshot.records ?? []).map((record) => [anchorOf(record.key), record.created]));
    const created = records.map((record) => byAnchor.get(record.id));
    for (const [index, record] of records.entries()) {
      assert.ok(created[index], `${record.id} is listed and the snapshot does not date it`);
    }
    assert.deepEqual(created, [...created].sort().reverse(), `the case list is not ordered newest first: ${created.join(', ')}`);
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
    assert.match(html, /<select data-record-surface\b/, 'the list has no surface filter');
    assert.match(html, /<select data-record-basis\b/, 'the list has no basis filter');
    assert.match(
      html,
      /<div class="runs__filters"[^>]*>[\s\S]*?data-record-reset[\s\S]*?<\/div>/,
      'the filters have no reset control',
    );
  });

  test('the tag filters offer the tokens the cases carry', () => {
    const surfaces = Object.keys(SURFACE_LABELS).filter((token) =>
      records.some((record) => record.surfaces.includes(token)),
    );
    const bases = Object.keys(BASIS_LABELS).filter((token) =>
      records.some((record) => record.basis.includes(token)),
    );
    assert.deepEqual(options('data-record-surface'), surfaces);
    assert.deepEqual(options('data-record-basis'), bases);
  });

  test('a case states the tag layers its record declares', () => {
    assert.ok(snapshot, 'hub/src/data/corpus.json is missing: run npm run corpus:sync');
    const byAnchor = new Map((snapshot.records ?? []).map((record) => [anchorOf(record.key), record]));
    let shown = 0;
    for (const listed of records) {
      const record = byAnchor.get(listed.id);
      assert.ok(record, `${listed.id} is listed and the snapshot does not name it`);
      const surfaces = (record.surfaces ?? []).map((token) => SURFACE_LABELS[token] ?? token).join(', ');
      const basis = (record.basis ?? []).map((token) => BASIS_LABELS[token] ?? token).join(', ');
      assert.deepEqual(
        listed.surfaces,
        record.surfaces ?? [],
        `${listed.id} carries surfaces for a record that declares ${JSON.stringify(record.surfaces ?? [])}`,
      );
      assert.deepEqual(
        listed.basis,
        record.basis ?? [],
        `${listed.id} carries a basis for a record that declares ${JSON.stringify(record.basis ?? [])}`,
      );
      assert.equal(
        listed.facts.Surfaces ?? '',
        surfaces,
        `${listed.id} states surfaces for a record that declares "${surfaces}"`,
      );
      assert.equal(
        listed.facts.Basis ?? '',
        basis,
        `${listed.id} states a basis for a record that declares "${basis}"`,
      );
      if (surfaces || basis) shown += 1;
    }
    assert.ok(shown > 0, 'no case states the tag it exercised');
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

  test('the proof matrix is the coverage export', () => {
    assert.ok(coverage, 'hub/src/data/corpus.json is missing: run npm run corpus:sync');
    assert.deepEqual(
      groupHeaders.map((group) => group.label),
      expectedGroups.map((group) => group.label),
      'the group header labels are not the export groups',
    );
    assert.deepEqual(
      groupHeaders.map((group) => group.span),
      expectedGroups.map((group) => group.kinds.length),
      'the group header spans are not the export group sizes',
    );
    assert.deepEqual(
      kindHeaders.map((kind) => kind.label),
      aggregatedKinds.map((kind) => kind.label),
      'the kind columns are not the export aggregated kinds',
    );


    assert.deepEqual(
      definitions.map((entry) => entry.label),
      aggregatedKinds.map((kind) => kind.label),
      'the definitions are not the export substrate and medium kinds',
    );
    assert.deepEqual(
      definitions.map((entry) => entry.stated),
      aggregatedKinds.map((kind) => kind.tier === 'stated'),
      'the definitions carry a stated badge',
    );
    for (const [index, kind] of aggregatedKinds.entries()) {
      assert.equal(
        definitions[index].verdict,
        `${kind.verdict}.`,
        `${kind.key} does not state its exported verdict`,
      );
      assert.equal(
        definitions[index].detail,
        `${kind.verdict}.`,
        `${kind.key} shows more than its legend title`,
      );
      assert.equal(
        definitions[index].description,
        `${kind.verdict}. ${kind.conditions.join('; ')}.`,
        `${kind.key} does not carry its full description for hover`,
      );
    }
    assert.equal(partRows.length, coverage.parts.length, 'the matrix does not draw every export part');
    for (const part of coverage.parts) {
      const row = partRows.find((entry) => entry.id === part.id);
      assert.ok(row, `${part.id} is in the export and not in the matrix`);
      assert.equal(row.note, part.note ?? '', `${part.id} does not state its exported note`);
      assert.equal(row.cells.length, aggregatedKinds.length, `${part.id} does not carry every evidence column`);
      for (const [index, kind] of aggregatedKinds.entries()) {
        const cell = part.cells.find((entry) => entry.kind === kind.key);
        const expectedState = cell?.state ?? (kind.tier === 'stated' ? 'stated' : 'planned');
        assert.equal(
          row.cells[index].state,
          expectedState,
          `${part.id}:${kind.key} states ${row.cells[index].state}`,
        );

        if (cell) {
          const expectedTitle = `${part.name}, ${kind.label}: ${stateText(cell)}`;
          assert.ok(
            row.cells[index].title.includes(expectedTitle),
            `${part.id}:${kind.key} title "${row.cells[index].title}" does not state "${expectedTitle}"`,
          );
        }
      }
    }
  });

  test('the orbit view carries the cases that overlap cells', () => {
    assert.ok(sphere, 'the orbit view has no cell source');
    assert.match(html, /Lines join the cells one case cites/, 'the orbit view does not state what the case lines are');
    assert.ok(Array.isArray(sphere.cases) && sphere.cases.length > 0, 'the orbit view names no multi-cell case');
    const partIds = new Set((sphere.rays ?? []).map((ray) => ray.id));
    const kindKeys = new Set((sphere.kinds ?? []).map((kind) => kind.key));
    for (const entry of sphere.cases) {
      assert.ok(entry.cells.length > 1, `${entry.key} links fewer than two cells`);
      for (const cell of entry.cells) {
        assert.ok(partIds.has(cell.part), `${entry.key} names part ${cell.part} the orbit view does not draw`);
        assert.ok(kindKeys.has(cell.kind), `${entry.key} names kind ${cell.kind} the orbit view does not draw`);
      }
    }
  });

  test('the legend is the exported state vocabulary', () => {
    assert.ok(coverage, 'hub/src/data/corpus.json is missing: run npm run corpus:sync');
    const established = stateByKey.get('established');
    assert.deepEqual(
      legend,
      [
        `${established.label}, opens its run`,
        '4 cases cite the cell',
        `${established.label}, record below`,
        coverage.provisional.label,
        stateByKey.get('planned').label,
        stateByKey.get('stated').label,
        stateByKey.get('impossible').label,
      ],
      'the legend is not the exported state vocabulary',
    );
  });
});

describe('coverage export', { skip }, () => {
  test('the snapshot states the vocabulary and governance the page draws', () => {
    assert.ok(snapshot, 'hub/src/data/corpus.json is missing: run npm run corpus:sync');
    assert.ok(coverage, 'the snapshot states no coverage');
    assert.equal(coverage.states.length, 4, 'the export does not state the four cell states');
    assert.equal(coverage.groups.length, 4, 'the export does not state the four groups');
    assert.equal((coverage.kinds ?? []).length, 10, 'the export does not state the ten kinds');
    assert.equal(
      (coverage.kinds ?? []).filter((kind) => kind.key !== 'pkg').length,
      9,
      'the export does not state the nine evidence kinds',
    );
    assert.match(snapshot.source_digest ?? '', /^sha256:[0-9a-f]{64}$/, 'the export states no source digest');
    const stated = coverage.kinds
      .filter((kind) => kind.tier === 'stated')
      .map((kind) => kind.key)
      .sort();
    assert.deepEqual(
      [...(snapshot.governance?.stated_axes ?? [])].sort(),
      stated,
      'the governance stated axes do not match the stated kinds',
    );
    assert.ok((snapshot.governance?.rules ?? []).length >= 5, 'the export states no governance rules');
    assert.equal(snapshot.governance?.limits?.copies_per_runner, 2, 'the export does not state the copy ceiling');
    const stressKeys = (snapshot.stress?.axes ?? []).map((axis) => axis.key);
    assert.deepEqual(stressKeys, ['clk', 'conc', 'arena', 'pwr'], 'the export does not state the stress axes');
    for (const key of stressKeys) {
      assert.ok(
        !coverage.kinds.some((kind) => kind.key === key),
        `stress axis ${key} is also a coverage kind`,
      );
    }
  });

  test('every record states the layer of each tag it carries', () => {
    assert.ok(snapshot, 'hub/src/data/corpus.json is missing: run npm run corpus:sync');
    const held = snapshot.records ?? [];
    assert.ok(held.length > 0, 'the snapshot holds no record');
    const layers = { surfaces: surfaceTokens, basis: basisTokens };
    for (const record of held) {
      for (const [layer, allowed] of Object.entries(layers)) {
        const tokens = record[layer];
        if (tokens === undefined) continue;
        assert.ok(Array.isArray(tokens) && tokens.length > 0, `${record.key} ${layer} is not a non-empty list`);
        for (const token of tokens) {
          assert.ok(allowed.includes(token), `${record.key} names ${layer} token ${token}`);
        }
        assert.equal(new Set(tokens).size, tokens.length, `${record.key} repeats a ${layer} token`);
      }
      assert.ok(
        (record.surfaces ?? []).length + (record.basis ?? []).length > 0,
        `${record.key} states no tag`,
      );
    }
    const witness = held.find((record) => record.subject === 'esp32s3_fpga-litewing_icesugarpro-witness');
    assert.ok(witness, 'the snapshot holds no witness record');
    assert.deepEqual(witness.surfaces, ['abi'], 'the witness record does not state the ABI surface');
    assert.deepEqual(witness.basis, ['gate'], 'the witness record does not state the gate basis');
    const radio = held.filter((record) => record.subject === 'mcu-litewing_esp32c6-radio');
    assert.ok(radio.length > 0, 'the snapshot holds no radio record');
    for (const record of radio) {
      assert.deepEqual(record.surfaces, ['abi'], `${record.key} does not state the ABI surface`);
      assert.ok(!record.basis?.length, `${record.key} states a basis and no gate ran`);
    }
    const device = held.find((record) => record.subject === 'device');
    assert.ok(device, 'the snapshot holds no device record');
    assert.ok(!device.surfaces?.length, 'the device record states a surface it did not cross');
    assert.deepEqual(device.basis, ['reference'], 'the device record does not state the reference basis');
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

  test('a page draws the tag layers its record declares', () => {
    const page = (path) => readFileSync(join(DIST, path), 'utf8');
    assert.match(page('index.html'), /<span class="tile__tag">ABI<\/span>/, 'the grid draws no surface tag');
    assert.match(
      page('witness/index.html'),
      /<span class="platform-tag" title="foreign-function boundary">ABI<\/span>/,
      'the witness page does not draw the ABI tag',
    );
    assert.match(
      page('witness/index.html'),
      /<span class="platform-tag" title="independent gate-level or format-level implementation">Gate<\/span>/,
      'the witness page does not draw the gate tag',
    );
    assert.match(
      page('record-outlives-part/index.html'),
      /<span class="platform-tag" title="reference implementation using the Rust engine crate">Ref<\/span>/,
      'the reference page does not draw the reference tag',
    );
    assert.match(
      page('record-over-radio/index.html'),
      /<span class="platform-tag" title="foreign-function boundary">ABI<\/span>/,
      'the radio page does not draw the ABI tag',
    );
    assert.match(
      page('notes/two-readers/index.html'),
      /<span class="platform-tag" title="independent gate-level or format-level implementation">Gate<\/span>/,
      'the note page does not draw the gate tag',
    );
  });

  test('the text surfaces a reader and an agent read are written', () => {
    for (const file of ['index.html', 'index.md', 'llms.txt', 'proofs/index.html']) {
      const path = join(DIST, file);
      assert.ok(existsSync(path), `${file} is missing`);
      assert.ok(readFileSync(path, 'utf8').trim().length > 0, `${file} is empty`);
    }
  });
});
