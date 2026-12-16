// The corpus list Delta reads is assembled from the export, so what the board commits has to be what the export says.
//
// Delta holds no measurement and names no subject of its own. A list that names a record the export does not carry sends
// a view to bytes that are not there, so the list is checked rather than trusted.
//
// The export is the site's committed snapshot under `demo/src/data`, so these readings need no external checkout.

import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';

const ROOT = fileURLToPath(new URL('../', import.meta.url));

/** The export snapshot the site commits. */
const HELD = `${ROOT}../demo/src/data`;
const taken = existsSync(`${HELD}/corpus.json`);

/** The two blackboards the center holds: the demonstrations and the measurements. */
const BLACKBOARDS = { demo: 'corpus-demo', bench: 'corpus-bench' };

/**
 * One cell of the graticule, in the place's own numbers.
 *
 * A window is measured in cells and a unit is placed in the place's own coordinates, so the two are compared through this:
 * the frame reads a place's x as `x / vh`, one cell is ten degrees, and the shell's radius is what degrees are measured
 * at. It is the same conversion the board's own tool writes its grid with.
 */
const cellPlace = (place: Place): number => ((10 * Math.PI) / 180) * 1.25 * place.view[3];

interface Subject {
  id: string;
  activity: string;
  claim: string;
  revision: string;
  created: string;
  class: string;
  records: string[];
}

interface Unit {
  role?: string;
  at: { record: [number, number] };
  views?: {
    id: string;
    kind: string;
    medium?: string;
    src: string;
    folded?: boolean;
    poster?: string;
    cells?: [number, number];
  }[];
}

interface Place {
  view: [number, number, number, number];
  sector?: [number, number];
  cell?: [number, number][];
  ground?: boolean;
  units?: Record<string, Unit>;
}

const list = JSON.parse(readFileSync(`${ROOT}corpus/index.json`, 'utf8')) as {
  format: string;
  claims: Record<string, string[]>;
  subjects: Subject[];
  plans: { id: string; claim: string; records: string[] }[];
};

const exported = taken
  ? (JSON.parse(readFileSync(`${HELD}/corpus.json`, 'utf8')) as {
      claims: Record<string, string[]>;
      records: { key: string; subject: string }[];
    })
  : { claims: {}, records: [] };

const projectOf = (activity: string) =>
  JSON.parse(readFileSync(`${ROOT}projects/${BLACKBOARDS[activity as 'demo' | 'bench']}/project.json`, 'utf8')) as {
    resources: { kind: string; at: any }[];
  };

const resource = <T>(activity: string, kind: string): T =>
  projectOf(activity).resources.find((entry) => entry.kind === kind)!.at as T;

const unitsOf = (activity: string) => resource<Place>(activity, 'place').units ?? {};

test.skipIf(!taken)('the committed list is the one the export assembles', () => {
  // The generator is the one implementation of the assembly, so the check asks it rather than restating it here.
  expect(() =>
    execFileSync(process.execPath, ['tools/corpus.mjs', '--check'], { cwd: ROOT }),
  ).not.toThrow();
});

test.skipIf(!taken)('every subject is one the export carries, and every record it lists is a key in the export', () => {
  const keys = new Set(exported.records.map((record) => record.key));
  // A plan is a record about work rather than evidence of it, so the corpus keeps it in its own list: a subject is a
  // name the place stands, and a plan is one the place does not stand yet.
  const planned = new Set(list.plans.map((plan) => plan.id));
  const subjects = new Set(
    exported.records.map((record) => record.subject).filter((subject) => !planned.has(subject)),
  );

  expect(list.subjects.map((subject) => subject.id).sort()).toEqual([...subjects].sort());
  expect(
    [...planned].sort(),
    'a plan is not a subject, so none of them is drawn in the space',
  ).toEqual(list.plans.map((plan) => plan.id).sort());
  for (const subject of list.subjects) {
    expect(subject.records.length, `${subject.id} lists at least one record`).toBeGreaterThan(0);
    for (const key of subject.records) {
      expect(keys.has(key), `${subject.id} names ${key}, which the export carries`).toBe(true);
    }
  }
});

test.skipIf(!taken)('the claim a record rests on is carried through, so a view can tell an unbacked claim apart', () => {
  expect(list.claims).toEqual(exported.claims);
  expect(list.format).toBe('corpus/0.2');
});

test.skipIf(!taken)('the projects and their board are what the index says', () => {
  // Both are generated, and both are checked against their own source rather than restated here.
  expect(() =>
    execFileSync(process.execPath, ['tools/corpus-board.mjs', '--check'], { cwd: ROOT }),
  ).not.toThrow();
  expect(() =>
    execFileSync(process.execPath, ['tools/board.mjs', '--set', 'corpus', '--check'], { cwd: ROOT }),
  ).not.toThrow();
});

test.skipIf(!taken)('a subject is a name the place stands, not a machine the console offers to address', () => {
  // What the panel calls its rows comes from the board, so the board says it rather than leaving a cockpit's word for a
  // machine on a row that is a record.
  const spec = JSON.parse(readFileSync(`${ROOT}projects/corpus.board.json`, 'utf8')) as {
    vocabulary?: { member?: { one?: string } };
    deploy?: { project?: string; url?: string };
    order?: string[];
  };
  expect(spec.vocabulary?.member?.one, 'the board says what its rows are').toBe('subject');
  expect(spec.deploy?.project, 'the center is a project of its own').toBe('ktema-corpus-viewer');
  expect(spec.deploy?.url, 'the center stands at its own address').toBe('https://ktema-corpus-viewer.pages.dev');
  expect(spec.order, 'the board holds the corpus blackboards').toEqual([BLACKBOARDS.demo, 'corpus-verify', BLACKBOARDS.bench]);

  // An atom is what a row is read by, and `writes` is the one that makes it an agent.
  for (const activity of Object.keys(BLACKBOARDS)) {
    const kinds = resource<Record<string, string[]>>(activity, 'kinds');
    for (const [kind, atoms] of Object.entries(kinds)) {
      expect(atoms, `${activity}'s ${kind} writes nothing`).not.toContain('writes');
    }
  }
});

test.skipIf(!taken)('each blackboard stands on its own ground, and the place draws no boundary around itself', () => {
  const places = Object.keys(BLACKBOARDS).map((activity) => resource<Place>(activity, 'place'));

  for (const place of places) {
    // A bearing says where a place stands on the shell, so two blackboards are not read as one space.
    expect(place.sector, 'a place names its bearing').toBeDefined();
    // A boundary ring would be furniture around a board that ends where its pictures do, so the place draws none.
    expect(place.cell, 'a place draws no boundary').toBeUndefined();
    expect((place as { ground?: boolean }).ground, 'and no floor under it').toBe(false);
  }
  const [left, right] = places[0].sector!;
  const [otherLeft, otherRight] = places[1].sector!;
  expect(places[0].sector, 'the two stand apart').not.toEqual(places[1].sector);
  // Far enough that one board is not read beside the other: a reader is on one board at a time, and a neighbour's place in
  // the same shell reads as furniture the reader did not ask for.
  expect(Math.hypot(left - otherLeft, right - otherRight), 'the two stand clear of each other').toBeGreaterThan(45);

  // A place is as wide as what it holds needs: no two units are drawn on top of one another.
  //
  // A unit's point is not the thing a reader sees: the window it opens is a patch around that point, and two units a
  // window's width apart with a window each are two pictures drawn over each other. So the rule is held to the windows,
  // not to the points, which is what the board read as before the spacing was computed from them.
  for (const activity of Object.keys(BLACKBOARDS)) {
    const place = resource<Place>(activity, 'place');
    // Every unit stands in a box of a picture's size, whether or not the corpus has published the picture yet: a stand
    // is what the place lays out, and a subject with no footage is still an entry beside the others.
    const stands = Object.entries(unitsOf(activity)).map(([id, unit]) => ({
      id,
      at: unit.at.record,
      cells: (unit.views ?? []).find((view) => view.kind === 'media')?.cells ?? [1.2, 0.75],
    }));
    for (let at = 0; at < stands.length; at += 1) {
      for (let other = at + 1; other < stands.length; other += 1) {
        const here = stands[at];
        const there = stands[other];
        // A stand is worth its own cells of the graticule, and the place's own numbers are read at the shell's radius.
        // Two stands clear each other when either axis is clear: a picture over another is one with both axes inside it.
        const cell = cellPlace(place);
        const across = Math.abs(here.at[0] - there.at[0]);
        const down = Math.abs(here.at[1] - there.at[1]);
        const needAcross = (here.cells[0] * cell) / 2 + (there.cells[0] * cell) / 2;
        const needDown = (here.cells[1] * cell) / 2 + (there.cells[1] * cell) / 2;
        expect(
          across >= needAcross || down >= needDown,
          `${activity} keeps ${here.id} and ${there.id} clear of each other (${Math.round(across)}x${Math.round(down)})`,
        ).toBe(true);
      }
    }

    // The stands are spread over both halves of the place and over both quarters of each, which is what the shell reads
    // as a theatre rather than as one band of pictures: a place is a patch of a sphere, and a single row of takes sits on
    // the equator where the pilot's own view is.
    const middle = place.view[1] + place.view[3] / 2;
    const halves = new Set(stands.map((stand) => (stand.at[1] < middle ? 'upper' : 'lower')));
    expect(halves.size, `${activity} lays its stands on both halves`).toBe(2);
  }
});

test.skipIf(!taken)('a subject plays what the center published of it, as one picture rather than two', () => {
  const demo = unitsOf('demo');
  // A unit's stand is the box of one picture, so a subject holds one window: the take, with the still the same page
  // publishes as its poster. Two windows in one box are drawn over each other and over the neighbour, which is why the
  // still is not a row of its own.
  expect(demo.smoke.views?.map((view) => view.medium), 'a run plays its take').toEqual(['video']);
  expect(demo.smoke.views?.[0]?.poster, 'and shows the still until its first frame decodes').toMatch(
    /^https:\/\//,
  );
  for (const [id, unit] of Object.entries(demo)) {
    expect((unit.views ?? []).length, `${id} stands at most one picture`).toBeLessThanOrEqual(1);
  }
  for (const unit of Object.values(unitsOf('demo'))) {
    for (const view of unit.views ?? []) {
      // A subject with footage carries it; one without carries the page that states it, which is where the site draws
      // it. Neither is a second rendering of the other.
      expect(['media', 'page'], 'a demonstrated subject carries footage or its page').toContain(view.kind);
      expect(view.src, 'and every window is an address, not a path in a tree').toMatch(/^https:\/\//);
    }
  }

  // A demonstration that published footage of its run carries no separate page entry: the picture and the take are the
  // page, drawn here. The ones the corpus has yet to publish footage for point at the site's page instead, and that one
  // entry is the address the site published.
  const pages = Object.values(unitsOf('demo')).flatMap((unit) =>
    (unit.views ?? []).filter((view) => view.kind === 'page'),
  );
  for (const view of pages) {
    expect(view.src).toBe(`https://hub.ktema.systems/${view.id.replace(/-page$/, '')}`);
  }

  // A measurement carries no window: its runs are its children, named by the day and the revision each was made from,
  // and opening one is the reading. A window over the whole subject would draw every run inside the place it was measured.
  for (const unit of Object.values(unitsOf('bench'))) {
    expect(unit.views ?? [], 'a measurement stands as its records rather than as a window').toEqual([]);
  }
});

test.skipIf(!taken)('a measurement\'s numbers are the records its room reads, and a demonstration publishes none', () => {
  const bench = readFileSync(`${ROOT}projects/${BLACKBOARDS.bench}/${BLACKBOARDS.bench}.txt`, 'utf8');
  const demo = readFileSync(`${ROOT}projects/${BLACKBOARDS.demo}/${BLACKBOARDS.demo}.txt`, 'utf8');

  // Every number the run wrote is a record, filed under the size it was measured at, the store that measured it and the
  // run it belongs to.
  expect(bench).toMatch(
    /^measured point_read_us@100000 0\.042 µs peer-baselines\/append_log\/host@\d{8}T\d{6}@\S+$/m,
  );
  expect(bench.match(/^measured /gm)?.length ?? 0, 'a bench run states its figures').toBeGreaterThan(100);
  expect(demo, 'a demonstration states what it shows').not.toMatch(/^measured /m);
  // A subject's own store holds the record it is established by.
  expect(demo).toMatch(/^fact smoke 1 smoke$/m);
});

test.skipIf(!taken)('every activity stands the space and the graph, and a measurement opens on its figures', () => {
  expect(resource<{ on: string[]; main: string }>('demo', 'views')).toEqual({
    on: ['shell', 'graph', 'records', 'intents', 'act', 'docs'],
    main: 'shell',
  });
  // A measurement is a table of numbers rather than a place with members, so the board that holds them opens on the
  // reading that draws them: a reader who comes for a subject is shown its chart instead of a point on a shell.
  expect(resource<{ on: string[]; main: string }>('bench', 'views')).toEqual({
    on: ['shell', 'figures', 'graph', 'records', 'docs'],
    main: 'figures',
  });
});

test.skipIf(!taken)('every subject is a unit on its own blackboard, and every unit a subject', () => {
  for (const activity of Object.keys(BLACKBOARDS)) {
    expect(Object.keys(unitsOf(activity)).sort(), `${activity}'s units`).toEqual(
      list.subjects
        .filter((subject) => subject.activity === activity)
        .map((subject) => subject.id)
        .sort(),
    );
  }
});

test.skipIf(!taken)('a subject holds its records as rows, and both boards stand them the same way', () => {
  const members = list.subjects.filter((subject) => subject.activity === 'demo');
  const sources = resource<{ member: string; kind: string; tree: { name: string }[] }[]>('demo', 'sources');

  expect(sources.map((source) => source.member).sort(), 'the demonstration sources').toEqual(
    members.map((subject) => subject.id).sort(),
  );
  for (const subject of members) {
    const source = sources.find((each) => each.member === subject.id)!;
    expect(source.kind, `${subject.id} is declared, not asked of a room`).toBe('mock');
    expect(source.tree.length, `${subject.id}'s records`).toBe(subject.records.length);
    for (const node of source.tree) {
      expect(node.name, `${subject.id} names a run the way a reader scans it`).toMatch(/^\S+ \d{6}:\S+/);
    }
  }

  // A measurement holds its runs the same way, so a run is a row under its subject and the row a reader opens is the run
  // it names rather than a window that drew all of them.
  const measured = resource<{ member: string; kind: string; tree: { name: string }[] }[]>('bench', 'sources');
  expect(measured.map((source) => source.member).sort(), 'the measurement sources').toEqual(
    list.subjects
      .filter((subject) => subject.activity === 'bench')
      .map((subject) => subject.id)
      .sort(),
  );
  for (const source of measured) {
    expect(source.tree.length, `${source.member} holds its runs`).toBeGreaterThan(0);
    for (const node of source.tree) {
      expect(node.name, `${source.member} names a run by its day and revision`).toMatch(/^\S+ \d{6}:\S+/);
    }
  }
});

test.skipIf(!taken)('a measurement\'s runs are named by platform, day and revision, and each is its own origin', () => {
  const bench = readFileSync(`${ROOT}projects/${BLACKBOARDS.bench}/${BLACKBOARDS.bench}.txt`, 'utf8');
  const tokens = new Set<string>();
  for (const line of bench.split('\n')) {
    if (!line.startsWith('measured ')) continue;
    const origin = line.split(' ')[4];
    const [subject, store, token] = origin.split('/');
    if (subject !== 'volume-sweep') continue;
    expect(store, 'the store is the middle of the origin').toMatch(/^[a-z_]+$/);
    expect(token, 'the run says the platform, the day and the revision').toMatch(
      /^[a-z-]+@\d{8}T\d{6}@\S+$/,
    );
    tokens.add(token);
  }
  expect(tokens.size, 'every run the corpus holds is its own origin').toBeGreaterThan(1);
  // Two runs of one revision on one day are two runs, and the time makes them two origins rather than one overwritten.
  expect([...tokens].some((token) => token.includes('@20261121T105153@'))).toBe(true);
  expect([...tokens].some((token) => token.includes('@20261121T105353@'))).toBe(true);
});

test.skipIf(!taken)('a planned page is not a unit, and an intent is a thing the export states', () => {
  const docs = JSON.parse(readFileSync(`${ROOT}src/corpus/docs.json`, 'utf8')) as {
    documents: { id: string; category: string }[];
  };
  const recorded = new Set(
    JSON.parse(readFileSync(`${ROOT}corpus/index.json`, 'utf8')).subjects.map((s: { id: string }) => s.id),
  );
  const planned = docs.documents.filter((doc) => doc.category === 'planned' && !doc.id.startsWith('runs/'));
  const board = readFileSync(
    `${ROOT}projects/${BLACKBOARDS.demo}/${BLACKBOARDS.demo}.txt`,
    'utf8',
  );
  const intents = new Set(
    board
      .split('\n')
      .filter((line) => line.startsWith('intent '))
      .map((line) => line.split(' ')[1]),
  );

  for (const plan of planned) {
    expect(recorded.has(plan.id), `${plan.id} is planned and has no record`).toBe(false);
    expect(Object.keys(unitsOf('demo')), `${plan.id} is a plan, so it is not a unit`).not.toContain(plan.id);
  }

  for (const intent of intents) {
    expect(planned.map((plan) => plan.id), `the board declares ${intent}`).toContain(intent);
  }

  for (const activity of Object.keys(BLACKBOARDS)) {
    for (const id of Object.keys(unitsOf(activity))) {
      const doc = docs.documents.find((each) => each.id === id);
      if (!doc) continue;
      expect(doc.category, `${id} has a record, so it is delivered`).not.toBe('planned');
    }
  }
});
