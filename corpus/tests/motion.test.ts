// A unit's ground is a reading it writes, and its place in the interface is a layout.
//
// The two are different questions about the same unit. The sphere is the interface's own space: a member stands in the
// cell the layout gives it, and the record's position facts are what the map follows. So a move changes where the unit
// is on the earth and nowhere at all on the sphere, which is what keeps the sphere from replaying a map.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';

import { bundleOf, type ProjectDocument } from '@ssccsorg/skene-frame/lib/project';
import { titleOf } from '@ssccsorg/skene-kernel';
import type { Bundle, Entry } from '@ssccsorg/skene-kernel';
import {
  buildModel,
  geoOf,
  layoutOf,
  located,
  MAP_SPAN_METRES,
  nearBounds,
  ownView,
  worldOf,
  type GeoBox,
} from '@ssccsorg/skene-frame/lib/world';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
// The demonstration ships no footage while the clips are placeholders, so this reads the board as it was when it carried
// them: the motion these tests hold is the machinery's, not the deployment's content.
const board = JSON.parse(readFileSync(`${ROOT}tests/fixtures/projects-with-footage.json`, 'utf8')) as { projects: ProjectDocument[] };

function yard(): { bundle: Bundle; model: ReturnType<typeof buildModel> } {
  const document = board.projects.find((entry) => entry.id === 'game');
  expect(document, 'the board names the yard').toBeDefined();
  const bundle = bundleOf(document as ProjectDocument, board.projects);
  bundle.text = readFileSync(`${ROOT}${bundle.record}`, 'utf8');
  bundle.title = titleOf(bundle.text) || bundle.id;
  return { bundle, model: buildModel(bundle.text ?? '', bundle) };
}

/** A fact the room writes when a command moved a unit, in the place's own numbers. */
function moved(at: number, unit: string, x: number, y: number): Entry {
  return { kind: 'fact', at, origin: `${unit}/position`, bytes: 16, content: `${x},${y}` };
}

test('a unit stands in the cell the interface lays out, and its ground is the place coordinate', () => {
  const { bundle, model } = yard();
  const world = worldOf(model, model.scenes.length);
  const rover = world.standing.find((unit) => unit.id === 'rover-1');
  expect(rover?.at).toEqual(layoutOf(bundle.place, bundle.place.units ?? {}).get('rover-1'));
  expect(rover?.ground[0], 'the place still says where the rover is on the ground').toBeCloseTo(70, 9);
  expect(rover?.ground[1]).toBeCloseTo(44, 9);
  expect(rover?.moved, 'the interface does not replay a move').toBe(false);
});

test('a map draws only the units whose kind presents a location', () => {
  const { model } = yard();
  const world = worldOf(model, model.scenes.length);
  const placed = world.standing.filter(located).map((unit) => unit.id);
  // The machines present their own location. The gate, the console and the people are named without being placed, so a
  // map of the yard is a map of the machines rather than of everything the place mentions.
  expect(placed).toContain('rover-1');
  expect(placed).toContain('hexapod-1');
  expect(placed).toContain('drone-2');
  expect(placed).not.toContain('gate-1');
  expect(placed).not.toContain('referee-1');
});

test('a position a unit wrote moves its ground and not its place in the interface', () => {
  const { bundle, model } = yard();
  const end = model.events.at(-1)?.at ?? 0;
  const events = [...model.events, moved(end + 40, 'rover-1', 84, 46)];
  const before = worldOf(model, model.scenes.length);
  const world = worldOf(model, model.scenes.length, events.length, events);
  const rover = world.standing.find((unit) => unit.id === 'rover-1');
  const was = before.standing.find((unit) => unit.id === 'rover-1');

  expect(rover?.at, 'the interface cell is the same one').toEqual(was?.at);
  expect(rover?.ground[0], 'the ground is where the record put it').toBeCloseTo(84, 9);
  expect(rover?.ground[1]).toBeCloseTo(46, 9);
  expect(rover?.moved).toBe(false);
  const own = ownView(bundle.place, rover as NonNullable<typeof rover>).at;
  expect(own[0]).toBeCloseTo(84, 9);
  expect(own[1]).toBeCloseTo(46, 9);
});

test('the record of a move stands in the writer interface cell, not at the ground', () => {
  const { model } = yard();
  const end = model.events.at(-1)?.at ?? 0;
  const events = [...model.events, moved(end + 40, 'rover-1', 84, 46)];
  const world = worldOf(model, model.scenes.length, events.length, events);
  const rover = world.standing.find((unit) => unit.id === 'rover-1');
  const last = world.records.at(-1);

  expect(last?.event.origin).toBe('rover-1/position');
  expect(last?.at.slice(0, 2)).toEqual(rover?.at.slice(0, 2));
  expect(last?.at.slice(0, 2), 'and not the ground the fact names').not.toEqual([84, 46]);
});

test('the place own coordinates convert to the earth it declares, and to nothing when it declares none', () => {
  const { bundle } = yard();
  const bounds = bundle.place.geo?.bounds;
  expect(bounds, 'the yard anchors its own view').toBeDefined();
  if (!bounds) return;
  const [west, south, east, north] = bounds;
  expect(geoOf(bundle.place, [0, 0])).toEqual({ lng: west, lat: north });
  const corner = geoOf(bundle.place, [520, 176]);
  expect(corner?.lng).toBeCloseTo(east, 9);
  expect(corner?.lat).toBeCloseTo(south, 9);
  const middle = geoOf(bundle.place, [260, 88]);
  expect(middle?.lng).toBeCloseTo((west + east) / 2, 9);
  expect(middle?.lat).toBeCloseTo((north + south) / 2, 9);
  // A place with no box keeps its own plane rather than borrowing a geography it never declared.
  expect(geoOf({ view: [0, 0, 520, 176] }, [10, 10])).toBeNull();
});

test('the drone own view carries the real coordinate of where it stands', () => {
  const { bundle, model } = yard();
  const world = worldOf(model, model.scenes.length);
  const drone = world.standing.find((unit) => unit.id === 'drone-2');
  const own = ownView(bundle.place, drone as NonNullable<typeof drone>);

  expect(own.geo).not.toBeNull();
  expect(own.geo?.lng).toBeCloseTo(-114.99636, 4);
  expect(own.geo?.lat).toBeCloseTo(35.78609, 4);
  expect(own.bounds).toEqual(bundle.place.geo?.bounds);
});

test('a drone shows where it stands and the footage the place gives it', () => {
  const { bundle, model } = yard();
  const world = worldOf(model, model.scenes.length);
  const drone = world.standing.find((unit) => unit.id === 'drone-2');
  expect(drone, 'the yard stands a drone').toBeDefined();
  const own = ownView(bundle.place, drone as NonNullable<typeof drone>);

  expect(own.at[0]).toBeCloseTo(284, 3);
  expect(own.at[1]).toBeCloseTo(22, 3);
  expect(own.views.map((view) => view.id)).toEqual(['drone-2-eye', 'array-map']);
  // The second view is the array the drone carries for the whole site: one map over many units, which is the N:1
  // case the view model now states rather than a map of the drone alone.
  expect(own.views.find((view) => view.id === 'array-map')).toMatchObject({ kind: 'map', scope: 'place' });
  expect(own.path.at(-1)).toEqual(own.at);
});

test('a map follows the unit over a window a step can be seen in', () => {
  const bounds: GeoBox = [-114.99964, 35.78215, -114.99364, 35.78665];
  const middle = { lng: (bounds[0] + bounds[2]) / 2, lat: (bounds[1] + bounds[3]) / 2 };
  const metreAcross = (degrees: number) => degrees * 111320 * Math.cos((middle.lat * Math.PI) / 180);
  const metreUp = (degrees: number) => degrees * 110540;

  // A unit that has not moved still has a window with a step's worth of room, and it is centred on the unit.
  const still = nearBounds(bounds, [], middle);
  expect(metreAcross(still[2] - still[0])).toBeCloseTo(MAP_SPAN_METRES, 6);
  expect(metreUp(still[3] - still[1])).toBeCloseTo(MAP_SPAN_METRES, 6);
  expect(still[0]).toBeLessThan(middle.lng);
  expect(still[2]).toBeGreaterThan(middle.lng);
  expect(still[1]).toBeLessThan(middle.lat);
  expect(still[3]).toBeGreaterThan(middle.lat);

  // A wide panel keeps the width it was asked for; the short side follows the panel's own aspect instead of squaring
  // the window and showing three times the ground across that it shows up.
  const wide = nearBounds(bounds, [], middle, MAP_SPAN_METRES, 2.66);
  expect(metreAcross(wide[2] - wide[0])).toBeCloseTo(MAP_SPAN_METRES, 6);
  expect(metreUp(wide[3] - wide[1])).toBeCloseTo(MAP_SPAN_METRES / 2.66, 5);

  // A route longer than the floor keeps a margin, so the leader is not drawn against the window's edge.
  const east = { lng: middle.lng + 40 / (111320 * Math.cos((middle.lat * Math.PI) / 180)), lat: middle.lat };
  const walked = nearBounds(bounds, [middle, east], east);
  expect(metreAcross(walked[2] - walked[0])).toBeCloseTo(52, 4);

  // The window never shows ground outside the place, so a unit at the edge keeps the place's own edge.
  const edge = { lng: bounds[0], lat: middle.lat };
  expect(nearBounds(bounds, [], edge)[0]).toBe(bounds[0]);
  expect(metreAcross(nearBounds(bounds, [], edge)[2] - bounds[0])).toBeCloseTo(MAP_SPAN_METRES, 6);

  // A place with no geography has no map to fit, and the function says so with the box it was given.
  expect(nearBounds(bounds, [], null)).toEqual(bounds);
});

test('a content that is not a position moves nothing, so a reading is not read as a place', () => {
  const { model } = yard();
  const end = model.events.at(-1)?.at ?? 0;
  const events: Entry[] = [...model.events, { kind: 'fact', at: end + 40, origin: 'rover-1/wheel', bytes: 32, content: 'round 3' }];
  const before = worldOf(model, model.scenes.length);
  const world = worldOf(model, model.scenes.length, events.length, events);
  const rover = world.standing.find((unit) => unit.id === 'rover-1');
  const was = before.standing.find((unit) => unit.id === 'rover-1');

  expect(rover?.at).toEqual(was?.at);
  expect(rover?.ground[0]).toBeCloseTo(70, 9);
  expect(rover?.ground[1]).toBeCloseTo(44, 9);
});
