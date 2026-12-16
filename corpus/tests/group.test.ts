// The projects in the one space, held to the two things a group is: the place it stands at, and the state
// it carries. A project that is not open is not a separate space and not a directory entry beside one: it is
// one mark at the place its own patch is, summarising every member that is already standing there.
//
// The mark and the name beside it are placed by the same projection from the same bearing, so what is held
// here is that they cannot point at two different places. What the turn to a group does as it arrives is the
// third thing: the members come out of the group rather than appearing where they will be.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test, vi } from 'vitest';

import {
  FOV_MAX,
  SHELL,
  angleBetween,
  bearingOf,
  capRim,
  placed,
  sectorOf,
  unfold,
  zoneOf,
} from '@ssccsorg/skene-board';
import { bundleOf, type ProjectDocument } from '@ssccsorg/skene-frame/lib/project';
import { titleOf } from '@ssccsorg/skene-kernel';
import { neighboursOf } from '@ssccsorg/skene-frame/lib/world';
import { useView } from '@ssccsorg/skene-frame/stores/view';
import type { Bundle } from '@ssccsorg/skene-kernel';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const board = JSON.parse(readFileSync(`${ROOT}projects.json`, 'utf8')) as {
  projects: ProjectDocument[];
};

/** The closed patches when the drive is the one open, which are the groups the board draws. */
const groupsOf = () => neighboursOf(bundles, 'drive');

/**
 * The hand-arranged demonstration fields. The villa, the spiderwing and the kwaitsing stand outside the ring this
 * arrangement was tuned for, so they are not among the counts below; the ground they claim is held by the rule over every
 * project at the end of this file.
 */
const DEMO = board.projects.filter(
  (document) => !['villa', 'spiderwing', 'kwaitsing'].includes(document.id),
);

/** A document as the app reads it: its bundle, with the record its own bundle names. */
const bundleOfDocument = (document: ProjectDocument): Bundle => {
  const bundle = bundleOf(document, board.projects);
  bundle.text = readFileSync(`${ROOT}${bundle.record}`, 'utf8');
  bundle.title = titleOf(bundle.text) || bundle.id;
  return bundle;
};

const bundles: Bundle[] = DEMO.map(bundleOfDocument);

/** The place's own shape, which is the aspect its patch is laid out at. */
const ASPECT = 520 / 176;

/** The middle of a patch, which is where a group's mark and a group's name both stand. */
const centreOf = (neighbour: { sector: [number, number] }) => placed([0, 0, 0], ASPECT, neighbour.sector);

test('every project but the open one is a group, carrying its own declared state and its member count', () => {
  const groups = groupsOf();
  // Named from the board rather than written out here, so a project added to the demonstration is covered by
  // the rule instead of breaking a list. The count is what says the list is complete.
  expect(groups.map((group) => group.id).sort()).toEqual(
    DEMO.map((document) => document.id)
      .filter((id) => id !== 'drive')
      .sort(),
  );
  expect(groups.length, 'the board holds every project but the one it opens on').toBe(
    DEMO.length - 1,
  );
  for (const group of groups) {
    const source = bundles.find((bundle) => bundle.id === group.id) as Bundle;
    expect(group.status, `${group.id} carries what it declares`).toBe(source.status);
    expect(group.title, `${group.id} is named by its own record`).toBe(source.title);
    expect(group.units.length, `${group.id} stands for its members`).toBe(
      Object.keys(source.place.units ?? {}).length,
    );
    expect(group.units.length, `${group.id} stands for more than a mark`).toBeGreaterThan(1);
  }
  expect(groupsOf().some((group) => group.id === 'drive')).toBe(false);
});

test('a group stands at its own patch, which is the bearing the project declares', () => {
  for (const group of groupsOf()) {
    const declared = sectorOf((bundles.find((bundle) => bundle.id === group.id) as Bundle).place);
    const [azimuth, elevation] = bearingOf(centreOf(group));
    expect(elevation, `${group.id} stands on its own ring`).toBeCloseTo(declared[1], 6);
    expect(
      Math.abs(azimuth - declared[0]),
      `${group.id} stands at the bearing it declares`,
    ).toBeLessThan(1e-9);
    // Its members stand in its patch and not on its mark, and they are spread rather than piled: a group is
    // a summary of members that are already somewhere in the space, which is what makes it one reading of
    // them rather than a place the board has swept them into.
    const offsets = group.units.map((unit) => {
      const [unitAzimuth, unitElevation] = bearingOf(placed(unit.at, ASPECT, group.sector));
      return Math.hypot(unitAzimuth - azimuth, unitElevation - elevation);
    });
    expect(Math.min(...offsets), `${group.id}'s members are off its mark`).toBeGreaterThan(1e-3);
    expect(Math.max(...offsets), `${group.id} stands for a spread and not a point`).toBeGreaterThan(0.05);
  }
});

test("a field's ground is a cap its own members reach, and no field's cap reaches into another's", () => {
  const fields = neighboursOf(bundles, null).map((field) => {
    const members = field.units.map((unit) => placed(unit.at, field.aspect, field.sector));
    return { id: field.id, zone: zoneOf(members, field.sector), members };
  });
  expect(fields.length, 'the board names every field').toBe(bundles.length);

  for (const field of fields) {
    for (const member of field.members) {
      expect(
        angleBetween(member, field.zone.centre),
        `${field.id} holds every one of its own`,
      ).toBeLessThanOrEqual(field.zone.radius + 1e-9);
    }
    // The rim is the zone's own radius from its middle and the shell's own distance out, which is what makes
    // it a cap of the shell rather than a ring somewhere inside it.
    for (const point of capRim(field.zone.centre, field.zone.radius)) {
      expect(angleBetween(point, field.zone.centre)).toBeCloseTo(field.zone.radius, 9);
      expect(Math.hypot(...point)).toBeCloseTo(SHELL, 6);
    }
  }

  // The rule the arrangement is held to: two fields never claim the same ground. It is what makes the zone a
  // region with a shape instead of a wash, and it is why the demonstration's bearings are as far apart as they are.
  for (let one = 0; one < fields.length; one += 1) {
    for (let other = one + 1; other < fields.length; other += 1) {
      expect(
        angleBetween(fields[one].zone.centre, fields[other].zone.centre),
        `${fields[one].id} and ${fields[other].id} keep their own ground`,
      ).toBeGreaterThanOrEqual(fields[one].zone.radius + fields[other].zone.radius);
    }
  }
});

test('the cells pack against each other, and none claims another ground', () => {
  const fields = neighboursOf(bundles, null).map((field) => ({
    id: field.id,
    zone: zoneOf(
      field.units.map((unit) => placed(unit.at, field.aspect, field.sector)),
      field.sector,
    ),
  }));
  const gap = (one: (typeof fields)[number], other: (typeof fields)[number]) =>
    angleBetween(one.zone.centre, other.zone.centre) - one.zone.radius - other.zone.radius;
  const open = fields.find((field) => field.id === 'drive');
  const around = fields.filter((field) => field.id !== 'drive');
  expect(open, 'the board opens on the drive').toBeDefined();
  expect(around.length, 'the cells beside the open one').toBe(DEMO.length - 1);

  const seam = (Math.PI / 180) * 2;
  // The four the demonstration's story is told in stand on the open cell's own radii, which is a ring the five
  // of them fill: the open cell has no room left on it.
  const againstOpen = around.filter((field) => gap(open as (typeof fields)[number], field) <= seam);
  expect(againstOpen.length, 'four cells stand against the open one').toBe(4);

  // A honeycomb is a cell with a neighbour against it, and what is held here is that every cell is packed
  // against the nearest one it can reach, on that cell's own radii rather than on a spacing chosen for the
  // arrangement. The other two have no ground left on the open cell's ring, so they pack into pockets and stand
  // against one of the ring instead: one in the pocket above the drone, and one past the pump on the far left.
  // And no cell is against one it reached by overlapping, which is the rule the whole arrangement exists for.
  for (const field of fields) {
    const gaps = fields
      .filter((other) => other.id !== field.id)
      .map((other) => ({ id: other.id, gap: gap(field, other) }))
      .sort((left, right) => left.gap - right.gap);
    expect(gaps[0].gap, `${field.id} is against ${gaps[0].id}`).toBeLessThanOrEqual(seam);
    for (const other of gaps.slice(1)) {
      expect(other.gap, `${field.id} and ${other.id} keep their own ground`).toBeGreaterThan(0);
    }
  }
});

test('a member comes out of its group: shut it is the group and open it is its own place', () => {
  const group = groupsOf()[0];
  const centre = centreOf(group);
  const member = placed(group.units[0].at, ASPECT, group.sector);
  expect(unfold(member, centre, 0)).toEqual(centre);
  expect(unfold(member, centre, 1)).toEqual(member);
  // Between the two it is between the two, and it never passes the mark it came out of.
  const half = unfold(member, centre, 0.5);
  const from = Math.hypot(half[0] - centre[0], half[1] - centre[1], half[2] - centre[2]);
  const whole = Math.hypot(member[0] - centre[0], member[1] - centre[1], member[2] - centre[2]);
  expect(from).toBeCloseTo(whole / 2, 9);
});

test('a turn to another place opens as it arrives and pulls back at the middle', () => {
  useView.setState({ yaw: 0, pitch: 0, fov: 52, frame: [860, 398], held: false, arrival: 1 });
  const frames: FrameRequestCallback[] = [];
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => frames.push(callback));
  let clock = 0;
  const now = vi.spyOn(performance, 'now').mockImplementation(() => clock);
  try {
    const target = { yaw: Math.PI / 2, pitch: -0.2, fov: 40 };
    useView.getState().spin(target);
    expect(useView.getState().arrival, 'the place has not opened yet').toBe(1);
    let widest = 0;
    for (let step = 0; step < 200 && frames.length; step += 1) {
      clock += 20;
      frames.shift()?.(clock);
      widest = Math.max(widest, useView.getState().fov);
    }
    const view = useView.getState();
    expect(view.arrival, 'the place is open once the pilot is there').toBe(1);
    expect(view.yaw).toBeCloseTo(target.yaw, 6);
    expect(view.pitch).toBeCloseTo(target.pitch, 6);
    expect(view.fov).toBeCloseTo(target.fov, 6);
    // Nought to nought is 52 to 40, which never exceeds either end: a field wider than both is the pull back.
    expect(widest, 'the pilot pulls back on the way').toBeGreaterThan(Math.max(52, target.fov));
    expect(widest).toBeLessThanOrEqual(FOV_MAX);
  } finally {
    vi.unstubAllGlobals();
    now.mockRestore();
  }
});

test('no two projects claim the same ground, the ones added after the arrangement included', () => {
  // The tuned counts above are about the ring the demonstration was arranged on. This is the rule that ring
  // exists for, held over every project the board holds: a project added later lands on its own ground or it
  // is refused here rather than drawn over a neighbour.
  const everything = board.projects.map(bundleOfDocument);
  const fields = neighboursOf(everything, null).map((field) => ({
    id: field.id,
    zone: zoneOf(
      field.units.map((unit) => placed(unit.at, field.aspect, field.sector)),
      field.sector,
    ),
  }));
  expect(fields.length, 'the rule is about every project').toBe(everything.length);
  for (let one = 0; one < fields.length; one += 1) {
    for (let other = one + 1; other < fields.length; other += 1) {
      expect(
        angleBetween(fields[one].zone.centre, fields[other].zone.centre),
        `${fields[one].id} and ${fields[other].id} keep their own ground`,
      ).toBeGreaterThanOrEqual(fields[one].zone.radius + fields[other].zone.radius);
    }
  }
});
