// What the dashboard draws, held to what the readers derived.
//
// The subject is the derivation, not the DOM: the board, the plan, the trace and the stream all read
// the one model, so a test of the model is a test of all four. A drawing concern that only a browser
// can hold (a colour reaching a class) is the page's, and the tokens are checked where they are
// declared.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';

import { SHELL, kindInk, placed } from '@ssccsorg/skene-board';
import { cellOf, cellSize, distanceOf, type Cell, type Extent } from '@ssccsorg/skene-kernel';
import { bundleOf, type ProjectDocument } from '@ssccsorg/skene-frame/lib/project';
import { actors, entityOf, titleOf } from '@ssccsorg/skene-kernel';
import { GLYPHS, glyphOf } from '@ssccsorg/skene-board';
import { buildModel, fromPlace, geoOf, layoutOf, ownView, revealedCount, scenes, sceneStep, upto, routeOf, worldGround, worldOf } from '@ssccsorg/skene-frame/lib/world';
import { frameFromQuery } from '@ssccsorg/skene-frame/hooks/useRecordSource';
import type { Bundle } from '@ssccsorg/skene-kernel';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const board = JSON.parse(readFileSync(`${ROOT}projects.json`, 'utf8')) as {
  projects: ProjectDocument[];
};

/** A project as the app reads it: its bundle, and the text of the record its bundle names. */
function project(id: string): { bundle: Bundle; model: ReturnType<typeof buildModel> } {
  const document = board.projects.find((entry) => entry.id === id);
  expect(document, `the board names ${id}`).toBeDefined();
  const bundle = bundleOf(document as ProjectDocument, board.projects);
  bundle.text = readFileSync(`${ROOT}${bundle.record}`, 'utf8');
  bundle.title = titleOf(bundle.text) || bundle.id;
  return { bundle, model: buildModel(bundle.text ?? '', bundle) };
}

test('the yard stands on a real ground, and its own units land on it', () => {
  const { bundle } = project('spiderwing');
  const bounds = bundle.place.geo?.bounds;
  expect(bounds, 'the place declares a ground').toBeDefined();
  const [west, south, east, north] = bounds as [number, number, number, number];
  // The campus the record names, as OpenStreetMap has it (way 124838923, INRIA Sophia Antipolis). A ground outside
  // this box is a place the map draws somewhere other than the yard it says it is.
  expect(west).toBeGreaterThan(7.0673988);
  expect(east).toBeLessThan(7.0704207);
  expect(south).toBeGreaterThan(43.6140289);
  expect(north).toBeLessThan(43.616552);

  const spider = Object.values(bundle.place.units?.spiderpi.at ?? {}).at(-1) as [number, number];
  const geo = geoOf(bundle.place, spider);
  expect(geo, 'the spider has a point on the earth').not.toBeNull();
  expect(geo?.lng).toBeGreaterThan(west);
  expect(geo?.lng).toBeLessThan(east);
  expect(geo?.lat).toBeGreaterThan(south);
  expect(geo?.lat).toBeLessThan(north);
});

test('every project the board holds builds, and every glyph it names is drawn', () => {
  for (const document of board.projects) {
    const bundle = bundleOf(document, board.projects);
    const text = readFileSync(`${ROOT}${bundle.record}`, 'utf8');
    const model = buildModel(text, bundle);
    expect(model.scenes.length, `${document.id} cuts into scenes`).toBeGreaterThan(0);
    expect(model.unknown, `${document.id} is read whole`).toEqual([]);
    for (const unit of Object.values(bundle.place.units ?? {})) {
      if (unit.icon) {
        // A unit draws from the frame's font, and a project is free to name a shape the frame has never drawn: the
        // font is a set of drawings and not a statement about any project's kinds.
        expect(GLYPHS[unit.icon], `${document.id} names a drawn glyph`).toBeDefined();
      }
    }
  }
});

test('a unit that declares its own earth position is read there, and stands on the board where the place puts it', () => {
  const { bundle, model } = project('villa');
  const cut = scenes(model.events, bundle);
  const world = worldOf(model, cut.length);
  const satellite = world.standing.find((unit) => unit.id === 'satellite-1');
  expect(satellite, 'the villa stands a watching satellite').toBeDefined();
  if (!satellite) return;
  const seen = ownView(bundle.place, satellite);
  expect(seen.geo, 'the sub-point is the one the place declares').toEqual({
    lng: 7.4452677685,
    lat: 43.7512605273,
  });
  expect(seen.at, 'and the board still stands it where the place puts it').toEqual([420, 40]);
  expect(satellite.orbital, 'a unit with a sub-point is above the ground').toBe(true);
  expect(satellite.altitude, 'and stands at the height the place declares').toBe(550_000);
  expect(satellite.watch, 'and it watches the sub-point read back into the place').not.toBeNull();
  const ground = world.standing.find((unit) => unit.id === 'medevac-heli-1');
  expect(ground?.orbital, 'a unit with no sub-point stands on the ground').toBe(false);
  expect(ground?.altitude, 'and declares no height above it').toBeNull();
  expect(ground?.watch).toBeNull();
});

test('a step shows the records up to it and nothing after', () => {
  const { bundle, model } = project('drive');
  const cut = scenes(model.events, bundle);
  expect(cut.length, 'the drive cuts into the five scenes').toBe(5);
  expect(cut[0].from).toBe(0);
  for (let index = 1; index < cut.length; index += 1) expect(cut[index].from).toBe(cut[index - 1].to);
  expect(cut[cut.length - 1].to).toBe(model.events.length);
});

test('a cursor reveals a record at a time where a step reveals a scene', () => {
  const { bundle, model } = project('drive');
  const cut = scenes(model.events, bundle);
  expect(revealedCount(cut, { step: 2 })).toBe(upto(cut, 2));
  expect(revealedCount(cut, { cursor: 5 })).toBe(5);
  expect(revealedCount(cut, { cursor: model.events.length + 99 })).toBe(model.events.length);
  expect(sceneStep(cut, 0), 'before the first record there is no scene yet').toBe(0);
  expect(sceneStep(cut, cut[0].to)).toBe(1);
  expect(sceneStep(cut, model.events.length)).toBe(cut.length);
});

test('the world holds no record the frame has not reached', () => {
  const { bundle, model } = project('drive');
  const cut = scenes(model.events, bundle);
  const whole = worldOf(model, cut.length);
  const early = worldOf(model, 1, undefined, model.events.slice(0, 4).map((entry) => entry));
  expect(whole.records.length).toBeGreaterThan(early.records.length);
  expect(early.records.length).toBeLessThanOrEqual(4);
  // The board draws what arrived and not what the file holds, which is what makes the feed the source.
  const delivered = model.events.slice(0, upto(cut, 2)).filter((entry) => entry.kind !== 'claim');
  const mid = worldOf(model, 2, undefined, model.events.slice(0, upto(cut, 2)));
  expect(mid.records.length).toBe(delivered.length);
});

test('the record stands over the place it was written in, and it grows with the frame', () => {
  const { bundle, model } = project('drive');
  const cut = scenes(model.events, bundle);
  const world = worldOf(model, cut.length);
  const heights = world.records.map((point) => point.at[2]);
  expect(heights[0], 'the first record stands on the ground').toBe(0);
  for (let index = 1; index < heights.length; index += 1) {
    expect(heights[index]).toBeGreaterThan(heights[index - 1]);
  }
  const drive = world.records.find((point) => entityOf(point.event.origin) === 'servo-drive-3');
  expect(drive, 'a drive reading is on the board').toBeDefined();
});

test('a unit stands in the interface cell the layout gives it, and the record moves its ground', () => {
  const { bundle, model } = project('drive');
  const cut = scenes(model.events, bundle);
  const world = worldOf(model, cut.length);
  const ids = world.standing.map((unit) => unit.id);
  expect(ids).toContain('servo-drive-3');
  expect(ids).toContain('maintenance-robot-1');
  const robot = world.standing.find((unit) => unit.id === 'maintenance-robot-1');
  expect(robot?.at, 'the interface lays every member out').toEqual(
    layoutOf(bundle.place, bundle.place.units ?? {}).get('maintenance-robot-1'),
  );
  expect(robot?.moved, 'the sphere does not replay the route').toBe(false);
  expect(robot?.ground, 'the ground is the record own reading').not.toEqual([0, 0]);
  for (const unit of world.standing) expect(typeof unit.written, `${unit.id} carries what it wrote`).toBe('number');
});

test('the composition stands at the middle of its own patch, and that middle is not the pilot', () => {
  const { bundle, model } = project('drive');
  const world = worldOf(model, scenes(model.events, bundle).length);
  expect(world.store, 'the place names a store').not.toBeNull();
  // A cell's nucleus is at the centre of the cell: the composition is the one point every unit publishes to, so it stands
  // at the point its own patch is about rather than at a position inside it. Where a unit stands is the place's own
  // reading and this is not one of those positions.
  // A cell's nucleus is at the centre of the cell: the composition is the one point every unit publishes to, so it stands
  // at the point its own patch is about rather than at a position inside it. Where a unit stands is the place's own
  // reading and this is not one of those positions. It is asked of the conversion rather than written as nought: what is
  // held is that the composition stands at the middle of the place's own numbers, which is a fact about the place and not
  // about the board's origin happening to be there.
  const place = model.project.place;
  const view = place.view;
  expect(world.store, 'the composition stands at the middle of the place own numbers').toEqual(
    fromPlace(place, view[0] + view[2] / 2, view[1] + view[3] / 2),
  );
  // The middle of a place is a point of the shell straight ahead of the pilot and not the seat they sit at, so a
  // composition at that middle is in the field rather than at the eye.
  const [mx, my, mz] = placed([0, 0, 0], world.aspect, world.sector);
  expect(Math.hypot(mx, my, mz), 'the middle of the patch is a point of the shell').toBeCloseTo(SHELL, 6);
  expect(world.storeLabel).toBe('Blackboard');
  // The records the frame has reached, drawn over the units that wrote them.
  expect(world.records.length).toBeGreaterThan(0);
});

test('the chain the trace lights is the one the record holds', () => {
  const { model } = project('drive');
  const [chain] = model.chain;
  expect(chain.from?.label).toBe('window-now');
  expect(chain.worker).toBe('maintenance-robot-1');
  expect(chain.produced?.content).toBe('bearing-replaced');
  // The trace lights the chain that reaches a fact. The cell has a queue beside it, so this is the
  // first of three declarations, and the queue is what the space's own panel is read for.
  expect(model.intents.length).toBe(3);
  expect(model.hints.length).toBe(1);
});

test('a project with no declaration draws no chain', () => {
  // The ECU only observes: nothing in its record declares work, which is what the pitch's range
  // includes and what the trace has to survive.
  const { model } = project('ecu');
  expect(model.chain.length).toBe(0);
});

test('the entities are the ones the file names, and a hint has no writer', () => {
  const { model } = project('drive');
  const named = actors(model.records).map((actor) => actor.id);
  expect(named).toContain('servo-drive-3');
  expect(named).toContain('maintenance-robot-1');
  expect(named, 'the file names no writer for a hint').not.toContain('');
});

test('a unit carries a glyph, drawn rather than typed', () => {
  const { bundle } = project('drive');
  for (const [id, unit] of Object.entries(bundle.place.units ?? {})) {
    const glyph = glyphOf(unit.icon, null);
    expect(glyph, `${id} resolves to the drawn set`).toBe(GLYPHS[unit.icon ?? '']);
    expect(glyph.length).toBeGreaterThan(0);
  }
  // A unit the place names nothing for still draws, from the direction the record puts it in.
  expect(glyphOf(null, 'acts')).toBe(GLYPHS.arm);
  expect(glyphOf(null, 'writes')).toBe(GLYPHS.sensor);
});

test('the four kinds are one size and four colours', () => {
  // The colour is the whole of what says which kind; the size never carries it, because a size would
  // rank what the format does not.
  const ink = kindInk();
  const values = Object.values(ink);
  expect(values.length).toBe(4);
  expect(new Set(values).size, 'a kind is read from its own colour').toBe(4);
});

test('a project is its bundle, and its name is the one its own record carries', () => {
  const { bundle } = project('drive');
  // A name and not a sentence: what a project is called is the first comment its record opens with, so the label the
  // space draws for it is the project's own name rather than a line of its story.
  expect(bundle.title).toBe('Penang Cell');
  expect(bundle.resources).toEqual(['abilities', 'channel', 'kinds', 'record', 'clock', 'status', 'place']);
});

test('the project says which channel answers for it, and a bundle that says nothing reads as the sim', () => {
  // The room is the project's own reading and not the console's: the five fields the demonstration runs are
  // read from a sim standing in front of the engine, and a project whose work is real files declares the stack
  // instead. The sim is what a bundle that declares nothing gets, which is what lets a file written before the
  // kind existed read unchanged.
  expect(project('drive').bundle.channel).toBe('sim');
  const older = bundleOf({ id: 'older', resources: [{ kind: 'record', at: 'projects/drive/drive.txt' }] }, []);
  expect(older.channel).toBe('sim');
  const stacked = bundleOf(
    {
      id: 'stacked',
      resources: [
        { kind: 'channel', at: 'stack' },
        { kind: 'record', at: 'projects/drive/drive.txt' },
      ],
    },
    [],
  );
  expect(stacked.channel).toBe('stack');
});

test('every project is in one of the three states it can be in', () => {
  const states = new Set<string>();
  for (const document of board.projects) {
    const bundle = bundleOf(document, board.projects);
    expect(['running', 'idle', 'offline'], `${document.id} says what state it is in`).toContain(
      bundle.status,
    );
    states.add(bundle.status as string);
  }
  expect(states.size, 'and the board shows more than one of them').toBeGreaterThan(1);
});

test('every space the demonstration staffs has a person in charge and two on the team', () => {
  // Every field the demonstration tells a story about names a crew, and a project whose room is the stack does not: a
  // workspace's participants are what the stack says share it, so a crew declared here would be a second answer to who is
  // in the room. The count is what says every field was still read, including the one added from the frame.
  // The boards that staff a room, which is what this rule is about. `demo` shows two takes and `digital` answers through
  // the stack, so neither carries a crew of its own; they are selected rather than excluded by name, so a board added
  // later is covered by the rule instead of breaking a count.
  const staffed = board.projects.filter((document) => {
    const bundle = bundleOf(document, board.projects);
    return Object.values(bundle.place.units ?? {}).some((unit) => unit.icon === 'person');
  });
  // The nine the exhibition staffs, which is what says the selection still found them.
  expect(staffed.length, 'the fields the demonstration staffs').toBe(9);
  for (const document of staffed) {
    const bundle = bundleOf(document, board.projects);
    const people = Object.values(bundle.place.units ?? {}).filter((unit) => unit.icon === 'person');
    expect(people.filter((unit) => unit.role === 'admin').length, document.id).toBe(1);
    expect(people.filter((unit) => unit.role === 'member').length, document.id).toBe(2);
    const standing = worldOf(buildModel(readFileSync(`${ROOT}${bundle.record}`, 'utf8'), bundle), 1);
    for (const unit of standing.standing) {
      // A title belongs to a person and to nothing else. The farmer the field's record already had is a
      // person the place gives no title, and that is not a title anywhere else either.
      if (unit.title) expect(unit.icon, `${unit.id} carries a title because it is a person`).toBe('person');
    }
  }
});

test('a space whose room is the stack declares no crew of its own', () => {
  for (const entry of board.projects) {
    const bundle = bundleOf(entry, board.projects);
    if (bundle.channel !== 'stack') continue;
    expect(
      Object.values(bundle.place.units ?? {}).filter((unit) => unit.icon === 'person'),
      entry.id,
    ).toEqual([]);
  }

  const document = board.projects.find((entry) => entry.id === 'digital') as ProjectDocument;
  const bundle = bundleOf(document, board.projects);
  expect(bundle.channel).toBe('stack');
  // What stands there instead is a node per folder, which is the claim the whole surface rests on: a workspace
  // is an entity like a sensor is, and the difference between them is its payload.
  const icons = new Set(Object.values(bundle.place.units ?? {}).map((unit) => unit.icon));
  expect([...icons]).toEqual(['workspace']);
});

test('a project holds another project, and a resource no reader knows is refused by name', () => {
  const nested: ProjectDocument[] = [
    {
      id: 'inner',
      resources: [
        { kind: 'record', at: 'projects/drive/drive.txt' },
        { kind: 'clock', at: { record: 'the shift' } },
      ],
    },
    {
      id: 'outer',
      resources: [
        { kind: 'record', at: 'projects/drive/drive.txt' },
        { kind: 'project', at: 'inner' },
      ],
    },
  ];
  const outer = bundleOf(nested[1], nested);
  expect(outer.resources).toContain('project');
  expect((outer as unknown as { project: Bundle }).project.id).toBe('inner');

  expect(() => bundleOf({ id: 'bad', resources: [{ kind: 'mcp', at: 'x' }] }, [])).toThrow(
    /no reader for a resource of kind mcp/,
  );
  expect(() => bundleOf({ id: 'empty', resources: [] }, [])).toThrow(/declares no record/);
});

test('a declaration that belongs to another observer is carried and not read', () => {
  // A bundle is read by more than one observer: the frame reads the record, the place and the kinds, and the room that
  // answers for the project reads its own machine vocabulary. The frame keeps that vocabulary as it was declared rather
  // than interpreting it or refusing it, so a project can bring observers this build was written before.
  const document: ProjectDocument = {
    id: 'sims',
    resources: [
      { kind: 'record', at: 'projects/game/game.txt' },
      { kind: 'sims', at: { rover: { parts: ['hub'], commands: [] } } },
    ],
  };
  const bundle = bundleOf(document, [document]);
  expect(bundle.resources).toContain('sims');
  expect((bundle as unknown as { sims: unknown }).sims).toEqual({ rover: { parts: ['hub'], commands: [] } });
});

test('a frame can be named in the address, so a screenshot is reproducible', () => {
  expect(frameFromQuery('?at=60').at).toBe(60);
  expect(frameFromQuery('?at=').at).toBeNull();
  expect(frameFromQuery('?at=abc').at).toBeNull();
  expect(frameFromQuery('').at).toBeNull();
  expect(frameFromQuery('?pace=250').pace).toBe(250);
  // A frame that names no pace asks for the run whole, so a project opens at its latest state rather
  // than replaying itself. A pace of zero is not a pace either.
  expect(frameFromQuery('').pace).toBeNull();
  expect(frameFromQuery('?pace=0').pace).toBeNull();
  // A frame names the record it picked as well as how far it has run, so an envelope can be framed.
  expect(frameFromQuery('?pick=intent:replace-bearing').pick).toBe('intent:replace-bearing');
  expect(frameFromQuery('?at=60').pick).toBeNull();
  // And it names the project, so a figure is of the space it says it is of. A board that always opened
  // its own first project made the rest of the address unreachable, which the README had promised.
  expect(frameFromQuery('?project=drone&at=20').project).toBe('drone');
  expect(frameFromQuery('?project=').project).toBeNull();
  expect(frameFromQuery('').project).toBeNull();
});

// The wire a unit's own reading is drawn along, and the one ground it is read in twice.
//
// The board's points are the place's own numbers mapped onto the shell, and a lattice may be worked out in either space.
// What is held here is that the two are one division of one ground, and that a route along the cells begins and ends at
// the marks it joins and steps one cell at a time between them: a wire that crossed a cell without touching its middle
// would be a wire the ground does not have.

const PLANE: Extent = [0, 0, 520, 176];
const PLANE_ASPECT = 520 / 176;

/** The step from one cell to the next, as a cell, so its own size is what is asked about. */
const step = (from: Cell, to: Cell): number => distanceOf({ q: to.q - from.q, r: to.r - from.r });

test('the ground divided in the place own numbers and in the board plane is one division', () => {
  const { view, size } = worldGround(PLANE_ASPECT);
  // A cell is `CELLS_TALL` over the same height either way, and a point of the ground falls in the same cell read in
  // either space. It is what lets the board lay a wire without being told the place's own view.
  expect(PLANE[3] * size, 'a cell of the place is the same fraction of the ground').toBeCloseTo(cellSize(PLANE), 6);
  for (let x = 5; x < 515; x += 41) {
    for (let y = 3; y < 175; y += 29) {
      const [px, py] = fromPlace({ view: PLANE }, x, y) as [number, number, number];
      expect(cellOf([px, py], size, view), `${x},${y}`).toEqual(cellOf([x, y], cellSize(PLANE), PLANE));
    }
  }
});

test('a wire meets both units, and steps one cell at a time between them', () => {
  const { view, size } = worldGround(PLANE_ASPECT);
  const store: [number, number, number] = [0, 0, 0];
  const unit = fromPlace({ view: PLANE }, 458, 43);
  const wire = routeOf(PLANE_ASPECT, store, unit);
  expect(wire[0], 'the wire meets the unit it starts from').toEqual(store);
  expect(wire[wire.length - 1], 'and the unit it reaches').toEqual(unit);
  // Every point between the two ends is the middle of a cell, and the cells form one chain from one thing's own to the
  // other's.
  const between = wire.slice(1, -1).map((point) => cellOf([point[0], point[1]], size, view));
  const chain = [cellOf([store[0], store[1]], size, view), ...between, cellOf([unit[0], unit[1]], size, view)];
  for (let index = 1; index < chain.length; index += 1) {
    expect(step(chain[index - 1] as Cell, chain[index] as Cell), `step ${index}`).toBe(1);
  }
  expect(wire.length, 'a thing three cells away is a route with the cells between them on it').toBeGreaterThan(2);
});

test('two things in one cell are a wire of two points', () => {
  const { view, size } = worldGround(PLANE_ASPECT);
  // Two things standing in the same cell have no cell to cross, so their wire is the declaration itself and not a route
  // that stops short of an end.
  const middle: [number, number, number] = [0, 0, 0];
  const near = fromPlace({ view: PLANE }, 260, 88);
  expect(cellOf([near[0], near[1]], size, view), 'the place own middle is the lattice own middle').toEqual({ q: 0, r: 0 });
  expect(routeOf(PLANE_ASPECT, middle, near)).toHaveLength(2);
});

test('every project declares the room its console answers, in the shape the frame reads', () => {
  // The declaration belongs in the resources: a project-level field is dropped by the reader, and the room then goes
  // with it, which is a board that looks right and a console with no exchange under it.
  for (const document of board.projects) {
    const bundle = bundleOf(document, board.projects);
    expect(bundle.abilities, `${document.id} declares the room`).toContain('console');
  }
});
