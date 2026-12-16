// A view stands in the run for its own window of seconds, and that window is what makes a camera a scene.
//
// The lift's camera is in the air from the launch, the robot's is on the ground while it scans, and the hospital's stands
// from the receiving. A view that had no window would be a camera that is everywhere at once, and a pilot could not tell
// which moment a picture belongs to. The times are the record's own, so the run and the picture cannot drift apart.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';

import { bundleOf, type ProjectDocument } from '@ssccsorg/skene-frame/lib/project';
import { buildModel, worldOf } from '@ssccsorg/skene-frame/lib/world';

const here = (path: string) => fileURLToPath(new URL(path, import.meta.url));
// The demonstration ships no footage while the clips are placeholders, so this reads the board as it was when it carried
// them. The scenes are what these tests hold; what the deployment shows is not.
const BOARD = JSON.parse(readFileSync(here('./fixtures/projects-with-footage.json'), 'utf8')) as { projects: ProjectDocument[] };
const VILLA = BOARD.projects.find((project) => project.id === 'villa') as ProjectDocument;
const TEXT = readFileSync(here('../projects/villa/villa-vigie.txt'), 'utf8');

const bundle = bundleOf(VILLA, BOARD.projects);
bundle.text = TEXT;
const model = buildModel(TEXT, bundle);

/** How many records the frame has revealed by a second of the run. */
const upto = (at: number) => model.events.filter((event) => event.at <= at).length;

const viewsAt = (at: number) =>
  worldOf(model, model.scenes.length, upto(at)).views.map((view) => view.id).sort();

test('the lift, the robot, the hospital, and the people have their own scenes', () => {
  expect(viewsAt(10), 'nothing is in the air before the emergency').toEqual([]);
  expect(viewsAt(30), 'the lift drone is away from the hospital').toEqual(['medevac-drone-1-eye']);
  expect(viewsAt(80), 'the lift is over the villa, the robot is down, and the drone is still up').toEqual([
    'medevac-drone-1-eye',
    'medevac-heli-1-eye',
    'rescue-robot-1-eye',
  ]);
  expect(viewsAt(90), 'the mother is aboard and the hospital is receiving').toEqual([
    'hospital-1-eye',
    'medevac-drone-1-eye',
    'medevac-heli-1-eye',
    'rescue-robot-1-eye',
  ]);
  expect(viewsAt(170), 'the hospital has her, and the machines that brought her are done').toEqual([
    'hospital-1-arrival',
    'hospital-1-eye',
  ]);
});

test('a view names its window on the bundle, and the window carries into the read view', () => {
  const robot = VILLA.resources
    .find((resource) => resource.kind === 'place')
    ?.at as { units: Record<string, { views?: { id: string; from?: number; to?: number }[] }> };
  expect(robot.units['rescue-robot-1']?.views?.[0]?.from, 'the robot starts at its descent').toBe(70);
  const view = model.project.place.units?.['rescue-robot-1']?.views?.[0];
  expect(view?.from).toBe(70);
  expect(view?.to).toBe(168);
});
