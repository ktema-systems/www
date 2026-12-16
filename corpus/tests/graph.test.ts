// The graph, held to the one reading the record model has: every participant keeps its own store.
//
// The board draws the space and the plan draws the place; the graph is where the shape of a run is read,
// and it had a node that every participant wrote into. That node was the reading the model does not have,
// so these assertions are what keep it out: the node set is the participants and nothing else, a
// participant that wrote nothing is a node with an empty store rather than a missing one, and no node is
// the sink every writer runs into.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';

import { graphOf } from '@ssccsorg/skene-frame/lib/graph';
import { bundleOf, type ProjectDocument } from '@ssccsorg/skene-frame/lib/project';
import { titleOf } from '@ssccsorg/skene-kernel';
import { buildModel, worldOf } from '@ssccsorg/skene-frame/lib/world';
import type { Bundle } from '@ssccsorg/skene-kernel';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const board = JSON.parse(readFileSync(`${ROOT}projects.json`, 'utf8')) as {
  projects: ProjectDocument[];
};

/** A project as the app reads it: its bundle, and the model of the record its bundle names. */
function project(id: string): { bundle: Bundle; model: ReturnType<typeof buildModel> } {
  const document = board.projects.find((entry) => entry.id === id);
  expect(document, `the board names ${id}`).toBeDefined();
  const bundle = bundleOf(document as ProjectDocument, board.projects);
  bundle.text = readFileSync(`${ROOT}${bundle.record}`, 'utf8');
  bundle.title = titleOf(bundle.text) || bundle.id;
  return { bundle, model: buildModel(bundle.text ?? '', bundle) };
}

test('the graph is the participants and the work, and no store they share', () => {
  const { bundle, model } = project('drive');
  const names = Object.keys(bundle.place.units ?? {});
  const graph = graphOf(model.events, bundle.place.units ?? {});

  // Every participant the place names is a node, because the space is the place's own list.
  const ids = graph.nodes.map((node) => node.id);
  for (const id of names) expect(ids, `${id} is on the graph`).toContain(id);

  // No node is anything but a participant: there is no store node and no synthetic sink.
  for (const node of graph.nodes) expect(names, `${node.id} is a participant`).toContain(node.id);

  // No node is the place every writer runs into: the edge set is declarations, not writes.
  const writers = graph.nodes.filter((node) => node.written > 0).length;
  const into = new Map<string, number>();
  for (const edge of graph.edges) into.set(edge.to, (into.get(edge.to) ?? 0) + 1);
  for (const [id, count] of into) {
    expect(count, `${id} is not the sink every writer runs into`).toBeLessThan(writers);
  }
});

test('a participant that wrote nothing is a node with an empty store, not a missing one', () => {
  const { bundle } = project('drive');
  const units = bundle.place.units ?? {};
  const graph = graphOf([], units);

  expect(graph.nodes.length).toBe(Object.keys(units).length);
  expect(graph.nodes.every((node) => node.written === 0)).toBe(true);
  expect(graph.edges).toEqual([]);
});

test("a unit's count is the records in its own store, which is what the board draws", () => {
  const { bundle, model } = project('drive');
  const graph = graphOf(model.events, bundle.place.units ?? {});
  const world = worldOf(model, model.scenes.length, model.events.length, model.events);
  const written = new Map(world.standing.map((unit) => [unit.id, unit.written]));

  for (const node of graph.nodes) {
    expect(node.written, `${node.id} holds its own records`).toBe(written.get(node.id) ?? 0);
  }
  expect(graph.nodes.some((node) => node.written > 0), 'the drive wrote something').toBe(true);
});

test('the work edges are the declarations, from the reader to the taker', () => {
  const { bundle, model } = project('drive');
  const graph = graphOf(model.events, bundle.place.units ?? {});
  // The second robot took the handover, and the drone's other piece of work is nobody's, so it is a
  // node with no edge rather than an edge to nowhere.
  expect(graph.edges.map((edge) => `${edge.from}->${edge.to}`)).toEqual([
    'servo-drive-3->maintenance-robot-1',
    'maintenance-robot-1->maintenance-robot-2',
  ]);
  for (const edge of graph.edges) expect(edge.label, 'an edge carries its declaration').toBeTruthy();
});
