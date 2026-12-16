// A change a pilot saves, held to what it does and to what it does not do.
//
// The point of a change is that it is not a rewrite: the record still says where the work happened and the
// place still declares who stands where, and the unit is where the pilot put it only once the change has
// been handed to the world. So what is asserted here is that the world moves the unit and leaves the
// record alone, and that one unit's change is one change however many fields it carries.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { beforeEach, expect, test } from 'vitest';

import { buildModel, scenes, worldOf, writerOf } from '@ssccsorg/skene-frame/lib/world';
import { parseScenario } from '@ssccsorg/skene-kernel';
import { bundleOf, type ProjectDocument } from '@ssccsorg/skene-frame/lib/project';
import { useEdits } from '@ssccsorg/skene-frame/stores/edits';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const board = JSON.parse(readFileSync(`${ROOT}projects.json`, 'utf8')) as {
  projects: ProjectDocument[];
};

function drive() {
  const document = board.projects.find((entry) => entry.id === 'drive') as ProjectDocument;
  const bundle = bundleOf(document, board.projects);
  bundle.text = readFileSync(`${ROOT}${bundle.record}`, 'utf8');
  return { bundle, model: buildModel(bundle.text ?? '', bundle) };
}

beforeEach(() => useEdits.getState().clear());

test('one unit has one change, and a field the caller did not name is kept', () => {
  const { set, drop } = useEdits.getState();
  set({ unit: 'servo-drive-3', at: [10, 20], abilities: null });
  set({ unit: 'servo-drive-3', at: null, abilities: ['hold'] });
  expect(useEdits.getState().changes.length, 'the second save is the same change').toBe(1);
  const [change] = useEdits.getState().changes;
  expect(change.at, 'the position the first save named stands').toEqual([10, 20]);
  expect(change.abilities).toEqual(['hold']);

  // A save that names no field is a save that changes nothing, and the change that is there stays: taking
  // it back is `drop`, which is a different thing to ask for.
  set({ unit: 'servo-drive-3', at: null, abilities: null });
  expect(useEdits.getState().changes.length).toBe(1);
  drop('servo-drive-3');
  expect(useEdits.getState().changes.length, 'the record has the unit again').toBe(0);
  // The branch is the space's, not the unit's, so a change taken back leaves where the branch is taken where
  // it was: the pilot may take it back afterwards.
  expect(useEdits.getState().fork).toBeNull();
});

test('a change moves the unit and leaves the record where the work happened', () => {
  const { bundle, model } = drive();
  const cut = scenes(model.events, bundle);

  const before = worldOf(model, cut.length);
  const beforeUnit = before.standing.find((unit) => unit.id === 'servo-drive-3');
  const at = beforeUnit?.ground ?? [0, 0];
  const moved: [number, number] = [at[0] + 40, at[1] - 20];

  const after = worldOf(model, cut.length, undefined, model.events, [
    { unit: 'servo-drive-3', at: moved, abilities: null },
  ]);
  const unit = after.standing.find((entry) => entry.id === 'servo-drive-3');
  expect(unit?.ground, 'the unit ground is where the pilot put it').toEqual(moved);
  expect(unit?.at, 'the interface does not move').toEqual(beforeUnit?.at);
  expect(unit?.moved).toBe(false);

  // The record did not move, which is the whole of what a change does not do.
  const was = before.records.filter((point) => writerOf(point.event) === 'servo-drive-3');
  const now = after.records.filter((point) => writerOf(point.event) === 'servo-drive-3');
  expect(now.length).toBe(was.length);
  for (let index = 0; index < now.length; index += 1) {
    expect(now[index].at[0]).toBeCloseTo(was[index].at[0]);
    expect(now[index].at[1]).toBeCloseTo(was[index].at[1]);
  }
});

test('abilities a pilot gave a unit are the abilities the world reads', () => {
  const { bundle, model } = drive();
  const cut = scenes(model.events, bundle);
  const after = worldOf(model, cut.length, undefined, model.events, [
    { unit: 'servo-drive-3', at: null, abilities: ['hold', 'report'] },
  ]);
  expect(after.standing.find((entry) => entry.id === 'servo-drive-3')?.abilities).toEqual([
    'hold',
    'report',
  ]);
  expect(
    worldOf(model, cut.length).standing.find((entry) => entry.id === 'servo-drive-3')?.abilities,
    'and without the change the place declares them',
  ).toEqual(['torque-control', 'position-control', 'fault-stop']);
});

test('a change the world is not handed changes nothing', () => {
  const { model, bundle } = drive();
  const cut = scenes(model.events, bundle);
  const plain = worldOf(model, cut.length, undefined, model.events, []);
  const withChanges = worldOf(model, cut.length, undefined, model.events, [
    { unit: 'conveyor-5', at: [1, 1], abilities: null },
  ]);
  const was = plain.standing.find((entry) => entry.id === 'conveyor-5');
  const now = withChanges.standing.find((entry) => entry.id === 'conveyor-5');
  expect(now?.at, 'the interface does not move').toEqual(was?.at);
  expect(now?.ground, 'the ground does').not.toEqual(was?.ground);
  expect(plain.standing.length).toBe(withChanges.standing.length);
  // A run of records is parsed once, so the file the test reads is the one the board reads.
  expect(parseScenario(bundle.text ?? '').unknown).toEqual([]);
});
