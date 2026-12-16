// The space's people, held to the one rule the room rests on: a person is named with the space and stands
// in it only once they have intervened.
//
// The board is a place the pilot is looking at rather than a place they are standing in, so a person
// declared by the place is not a thing in it. What puts a person on the board is taking work, which is the
// same act the intent queue is read for. That is asserted here across every project, and the farmer is the
// case that shows it: the field's work is taken by a person, so a person is in that space and in no other.
//
// A hint is the other reading held here, because it is the one record with no participant to name: its
// author is the layer that set the bounds, which is what a hint is.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';

import { bundleOf, type ProjectDocument } from '@ssccsorg/skene-frame/lib/project';
import { titleOf } from '@ssccsorg/skene-kernel';
import { POLICY, buildModel, whoOf, worldOf } from '@ssccsorg/skene-frame/lib/world';
import type { Bundle } from '@ssccsorg/skene-kernel';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const board = JSON.parse(readFileSync(`${ROOT}projects.json`, 'utf8')) as {
  projects: ProjectDocument[];
};

/** A project as the app reads it: its bundle, the model of its record, and the space at the end of the run. */
function project(id: string) {
  const document = board.projects.find((entry) => entry.id === id);
  expect(document, `the board names ${id}`).toBeDefined();
  const bundle = bundleOf(document as ProjectDocument, board.projects);
  bundle.text = readFileSync(`${ROOT}${bundle.record}`, 'utf8');
  bundle.title = titleOf(bundle.text) || bundle.id;
  const model = buildModel(bundle.text ?? '', bundle);
  const world = worldOf(model, model.scenes.length, model.events.length, model.events);
  return { bundle: bundle as Bundle, model, world };
}

test('a person stands on the board for the work they took, and for nothing else', () => {
  for (const document of board.projects) {
    const { world } = project(document.id);
    for (const unit of world.present) {
      if (unit.properties.person) {
        expect(unit.written, `${document.id}: ${unit.id} is on the board for its work`).toBeGreaterThan(0);
      }
    }
    // Every device the place declares is in the space, whether or not it has written.
    const devices = world.standing.filter((unit) => !unit.properties.person);
    for (const device of devices) {
      expect(
        world.present.some((unit) => unit.id === device.id),
        `${document.id}: ${device.id} is in the space`,
      ).toBe(true);
    }
  }
});

test('the field is taken by a person, so a person is in that space', () => {
  const { world } = project('field');
  const people = world.standing.filter((unit) => unit.properties.person);
  expect(people.map((person) => person.id)).toContain('farmer-2');
  expect(
    world.present.some((unit) => unit.id === 'farmer-2' && unit.properties.person),
    'the farmer took the work, so the farmer is in the space',
  ).toBe(true);
});

test('the drive names three people, and none of them has taken anything', () => {
  const { world } = project('drive');
  const people = world.standing.filter((unit) => unit.properties.person).map((unit) => unit.id);
  expect(people).toEqual(['line-manager-1', 'qa-inspector-2', 'technician-3']);
  expect(world.present.filter((unit) => unit.properties.person)).toEqual([]);
});

test('a hint is by the layer that set the bounds, which is the one record with no participant', () => {
  const { model } = project('drive');
  const hint = model.events.find((event) => event.kind === 'hint');
  expect(hint, 'the drive is bounded by a hint').toBeDefined();
  expect(whoOf(hint as NonNullable<typeof hint>)).toBe(POLICY);
});

test('a unit carries the ground it has stood on, and the interface does not replay it', () => {
  const { world } = project('drive');
  const robot = world.standing.find((unit) => unit.id === 'maintenance-robot-1');
  expect(robot, 'the drive names the robot that took the work').toBeDefined();
  // It is declared in every scene of the drive, so its path is the whole run's worth of grounds.
  expect(robot?.path.length).toBeGreaterThan(1);
  expect(robot?.moved, 'a route is the map reading, not the sphere').toBe(false);
  expect(robot?.ground, 'and the ground is the last of those stands').not.toEqual([0, 0]);

  // A unit the place stands in one place has a path of one and has not moved.
  const drive = world.standing.find((unit) => unit.id === 'servo-drive-3');
  expect(drive?.path.length).toBe(1);
  expect(drive?.moved).toBe(false);
});
