// A member's lower elements are one question with more than one source.
//
// The frame asks a source for one level. A mock tree, a folder, and the room are three adapters behind that question, and a
// project declares which one a member stands on. What is held here is that the declaration is data: no member gains a kind,
// and a project added in the frame carries the source it was given.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { beforeEach, expect, test } from 'vitest';

import { bundleOf, type ProjectDocument } from '@ssccsorg/skene-frame/lib/project';
import { setHost } from '@ssccsorg/skene-frame/lib/host';
import { NO_SHELL } from '@ssccsorg/skene-frame';
import { sourceFor } from '@ssccsorg/skene-frame/lib/sources';
import { geoOf, mappable, toPlace, worldOf } from '@ssccsorg/skene-frame/lib/world';
import { useScenario } from '@ssccsorg/skene-frame/stores/scenario';
import type { Place, SourceSpec } from '@ssccsorg/skene-kernel';

const here = (path: string) => fileURLToPath(new URL(path, import.meta.url));
const RECORD = readFileSync(here('../projects/drive/drive.txt'), 'utf8');
const VILLA = readFileSync(here('../projects/villa/villa-vigie.txt'), 'utf8');
const BOARD = JSON.parse(readFileSync(here('../projects.json'), 'utf8')) as { projects: ProjectDocument[] };
const VILLA_PROJECT = BOARD.projects.find((project) => project.id === 'villa') as ProjectDocument;
const VILLA_PLACE = VILLA_PROJECT.resources.find((resource) => resource.kind === 'place')?.at as Place;
const VILLA_SOURCES = VILLA_PROJECT.resources.find((resource) => resource.kind === 'sources')?.at as SourceSpec[];

const MOCK: SourceSpec = {
  member: 'workspace',
  kind: 'mock',
  tree: [
    {
      name: 'parts',
      holds: [{ name: 'leg-1' }, { name: 'camera' }],
    },
  ],
};

beforeEach(() => {
  // A member with no declared source reads the room, so the window says it has one: a window that names no host is a
  // page, and a page answers with its own files.
  setHost({
    reachable: false,
    static: false,
    ask: () => Promise.reject(new Error(NO_SHELL)),
    listen: async () => () => {},
  });
  useScenario.setState({
    status: 'ready',
    error: null,
    projects: [],
    models: {},
    opened: [],
    projectId: null,
    model: null,
  });
});

test('a mock source answers its declared level with the member leading each address', async () => {
  const source = sourceFor('p', 'workspace', [MOCK]);
  expect(source).not.toBeNull();
  expect(await source?.list({ member: 'workspace', at: '', dir: '' })).toEqual([
    { name: 'workspace/parts', dir: true },
  ]);
  expect(await source?.list({ member: 'workspace', at: '', dir: 'parts' })).toEqual([
    { name: 'workspace/parts/leg-1', dir: false },
    { name: 'workspace/parts/camera', dir: false },
  ]);
});

test('a member with no declared source keeps the room answer', () => {
  // The source register is a declaration and not a replacement: every project written before the resource existed reads
  // exactly as it did, and the fallback is the room the project's own channel names.
  expect(sourceFor('p', 'workspace', undefined)).not.toBeNull();
  expect(sourceFor('p', 'workspace', [])).not.toBeNull();
  expect(sourceFor('p', null, [MOCK])).toBeNull();
});

test('a project added in the frame carries its record and its source', () => {
  useScenario.getState().add({ id: 'added', text: RECORD, source: MOCK });
  const state = useScenario.getState();
  const added = state.projects.find((project) => project.id === 'added');
  expect(added?.sources).toEqual([MOCK]);
  expect(added?.record).toBe('inline');
  expect(added?.text, 'the record is the text the frame was handed').toBe(RECORD);
  expect(state.projectId, 'and the frame opens it').toBe('added');
  expect(state.models.added, 'the run is read once').toBeDefined();
});

test('a project with no record or a name already in the board is not added', () => {
  useScenario.getState().add({ id: 'empty', text: '   ', source: MOCK });
  expect(useScenario.getState().projects).toEqual([]);
  useScenario.getState().add({ id: 'added', text: RECORD, source: MOCK });
  useScenario.getState().add({ id: 'added', text: RECORD, source: MOCK });
  expect(useScenario.getState().projects.filter((project) => project.id === 'added')).toHaveLength(1);
});

test('the Villa La Vigie scenario is added from the frame, with its place and its source', () => {
  const answer = useScenario.getState().add({
    id: 'villa-added',
    title: 'Villa La Vigie: Emergency Lift',
    text: VILLA,
    place: VILLA_PLACE,
    source: VILLA_SOURCES[0],
    resources: VILLA_PROJECT.resources.filter((resource) => ['kinds', 'sims'].includes(resource.kind)),
  });
  expect(answer.ok, answer.ok ? '' : answer.issues.map((issue) => `${issue.path}: ${issue.message}`).join(', ')).toBe(
    true,
  );
  const state = useScenario.getState();
  const added = state.projects.find((project) => project.id === 'villa-added');
  expect(added, 'the scenario is a project the frame holds').toBeDefined();
  expect(added?.title).toBe('Villa La Vigie: Emergency Lift');
  expect(added?.place.geo?.bounds, 'the ground covers the villa and the hospital').toEqual([
    7.4202336, 43.724989, 7.4499545, 43.7641737,
  ]);
  // The villa's own place coordinate is the coordinate the project says it stands at, and the mother is at the villa
  // when the record opens.
  const villaAt = added?.place.units?.['mother-1']?.at.record;
  const villaGeo = added && villaAt ? geoOf(added.place, villaAt) : null;
  expect(villaGeo?.lat, 'the villa is at its own latitude').toBeCloseTo(43.751260527314365, 6);
  expect(villaGeo?.lng, 'and its own longitude').toBeCloseTo(7.445267768517704, 6);
  const hospitalAt = added?.place.units?.['hospital-1']?.at.record;
  const hospitalGeo = added && hospitalAt ? geoOf(added.place, hospitalAt) : null;
  expect(hospitalGeo?.lat, 'the hospital is at its own latitude').toBeCloseTo(43.73790212215134, 6);
  expect(hospitalGeo?.lng, 'and its own longitude').toBeCloseTo(7.424920371211215, 6);
  expect(added?.sources, 'and its workspace reads the source it declares').toEqual(VILLA_SOURCES);
  const model = state.models['villa-added'];
  const world = model ? worldOf(model, 1) : null;
  expect(world?.standing.map((unit) => unit.id), 'the people and the lift are in the space').toEqual(
    expect.arrayContaining(['mother-1', 'chairman-lee', 'medevac-heli-1', 'hospital-1']),
  );
  expect(mappable(added?.place ?? null, world), 'the place offers the map').toBe(true);

  // The rescue robot rides the lift: it starts at the hospital, descends at the villa for the scan, and rides back.
  const whole = model ? worldOf(model, model.scenes.length) : null;
  const robot = whole?.standing.find((unit) => unit.id === 'rescue-robot-1');
  const route = added && robot ? robot.path.map((point) => toPlace(point, added.place)) : [];
  expect(
    route.some(([x, y]) => Math.abs(x - 438) <= 1 && Math.abs(y - 58) <= 1),
    'the robot descends at the villa',
  ).toBe(true);
  const [backX, backY] = route.at(-1) ?? [0, 0];
  expect(backX, 'and rides back to the hospital').toBeCloseTo(82, 0);
  expect(backY).toBeCloseTo(118, 0);
});

test('a declaration the contract refuses is not added, and it says where it is wrong', () => {
  useScenario.setState({ projects: useScenario.getState().projects, opened: [], projectId: null, model: null });
  const before = useScenario.getState().projects.length;
  const answer = useScenario.getState().add({
    id: 'refused',
    text: 'a run',
    resources: [{ kind: 'telemetry', at: {} }],
  });
  expect(answer.ok).toBe(false);
  expect(useScenario.getState().projects).toHaveLength(before);
});

test('a bundle reads a sources resource without the frame naming a kind for a member', () => {
  const bundle = bundleOf({
    id: 'declared',
    resources: [
      { kind: 'record', at: 'inline' },
      { kind: 'sources', at: [MOCK] },
    ],
  });
  expect(bundle.sources).toEqual([MOCK]);
});

test('a member reached over a bridge answers with the address this build cannot reach', async () => {
  const bridge: SourceSpec = { member: 'robot-1', kind: 'bridge', at: 'spiderpi://1' };
  const source = sourceFor('villa', 'robot-1', [bridge]);
  expect(source, 'the source is a source like any other').not.toBeNull();
  await expect(source?.list({ member: 'robot-1', at: 'robot-1', dir: '' })).rejects.toThrow('spiderpi://1');
});
