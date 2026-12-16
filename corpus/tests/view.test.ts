// What the pilot can see, held to arithmetic rather than to a picture.
//
// The board is a cockpit: the pilot stands at the centre of a shell and the space is drawn around the
// forward view. The claim that makes it a cockpit rather than a scatter plot is "every unit at a
// glance", and that claim is a projection: a unit whose point falls outside the frame is a unit the
// pilot cannot see. So the projection is the subject here, and it is checked against every unit of
// every project at every scene, at the sizes the board is actually drawn at.
//
// The board and the plan must also agree about up and about across, or a unit that moves in one view
// moves the wrong way in the other. That is a second assertion about the same function.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';

import { ARC, LOOK, SHELL, aimAt, boardAt, fitView, forwardOf, patchAt, patchGrid, patchOf, placed, project, scene } from '@ssccsorg/skene-board';
import { dashes, picture, segments, surface } from '@ssccsorg/skene-board';
import { oklchToHex } from '@ssccsorg/skene-ui';
import * as THREE from 'three';
import { bundleOf, type ProjectDocument } from '@ssccsorg/skene-frame/lib/project';
import { titleOf } from '@ssccsorg/skene-kernel';
import { buildModel, workingSet, workingWindow, worldOf, writerOf } from '@ssccsorg/skene-frame/lib/world';
import type { Bundle, Entry } from '@ssccsorg/skene-kernel';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const board = JSON.parse(readFileSync(`${ROOT}projects.json`, 'utf8')) as {
  projects: ProjectDocument[];
};

/** The frames the board is drawn at: the desktop board and its own box, a wide board, and a narrow one. */
const FRAMES: [number, number][] = [
  [860, 398],
  [860, 435],
  [1182, 802],
  [1440, 900],
  [390, 420],
  [390, 290],
];

function project_(id: string): { bundle: Bundle; events: Entry[] } {
  const document = board.projects.find((entry) => entry.id === id);
  expect(document, `the board names ${id}`).toBeDefined();
  const bundle = bundleOf(document as ProjectDocument, board.projects);
  bundle.text = readFileSync(`${ROOT}${bundle.record}`, 'utf8');
  bundle.title = titleOf(bundle.text) || bundle.id;
  return { bundle, events: buildModel(bundle.text ?? '', bundle).events };
}

/** The scene's own centre, which is where the store stands. */
test('the store stands at the middle of the frame', () => {
  expect(scene([0, 0, 0])).toEqual([0, 0, -SHELL]);
  for (const [width, height] of FRAMES) {
    const [x, y, depth] = project(scene([0, 0, 0], width / height), width, height);
    expect(x, `centre x at ${width}x${height}`).toBeCloseTo(width / 2, 6);
    expect(y, `centre y at ${width}x${height}`).toBeCloseTo(height / 2, 6);
    expect(depth).toBeCloseTo(SHELL, 6);
  }
});

/**
 * The projection is not a drawing of the camera, it is the camera: the labels are placed with this
 * arithmetic and the marks are drawn by three.js from the same points, so the two must agree to the
 * pixel or a name stands beside a mark that is not its own. Writing the basis the other way round
 * mirrors the board, which a test of `project` against itself cannot see. So this builds the camera
 * three.js builds and holds the arithmetic to it.
 */
test('the projection is the camera three.js is given, and not its mirror', () => {
  const width = 860;
  const height = 398;
  const camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 1000);
  camera.position.set(0, 0, 0);

  const points: [number, number, number][] = [[0, 0, 0]];
  for (const document of board.projects) {
    const { bundle, events } = project_(document.id);
    const model = buildModel(bundle.text ?? '', bundle);
    for (let step = 1; step <= model.scenes.length; step += 1) {
      for (const unit of worldOf(model, step, undefined, events).standing) points.push(unit.at);
    }
  }
  expect(points.length, 'the space offers points to compare').toBeGreaterThan(20);

  // The pilot turns and zooms, so the agreement is held at more than one view. A basis built the other way
  // round is a mirror at every angle, and a view written out and then handed to three.js is a second
  // chance for the two to part company, which is the defect this test exists for.
  const views = [
    { yaw: 0, pitch: 0, fov: 52 },
    { yaw: 0.7, pitch: -0.25, fov: 80 },
    { yaw: -2.4, pitch: 0.4, fov: 24 },
  ];
  for (const view of views) {
    camera.fov = view.fov;
    camera.lookAt(...forwardOf(view));
    camera.updateMatrixWorld();
    camera.updateProjectionMatrix();
    for (const point of points) {
      const where = scene(point, width / height);
      const [mineX, mineY] = project(where, width, height, view);
      const ndc = new THREE.Vector3(where[0], where[1], where[2]).project(camera);
      expect(mineX, `x for [${point}] at ${JSON.stringify(view)}`).toBeCloseTo(((ndc.x + 1) / 2) * width, 4);
      expect(mineY, `y for [${point}] at ${JSON.stringify(view)}`).toBeCloseTo(((1 - ndc.y) / 2) * height, 4);
    }
  }
});

test('the pilot looks straight ahead, so the middle of the frame is on the axis', () => {
  // The camera's forward, written out: a point on the axis lands on the centre whatever its distance.
  for (const depth of [0.5, 1, 4]) {
    const [x, y] = project([0, 0, -depth], 860, 435);
    expect(x).toBeCloseTo(430, 6);
    expect(y).toBeCloseTo(217.5, 6);
  }
  // The frame is the field of view: the top edge is where the half-angle is reached, and a point to the
  // pilot's right is on the right of the frame.
  const view = { yaw: 0, pitch: 0, fov: 80 };
  const half = Math.tan((view.fov * Math.PI) / 360);
  expect(project([SHELL * half, 0, -SHELL], 1000, 1000, view)[0]).toBeCloseTo(1000, 6);
  expect(project([-SHELL * half, 0, -SHELL], 1000, 1000, view)[0]).toBeCloseTo(0, 6);
  // And the scene is on the side of the pilot that `LOOK` points at, which is the same thing the
  // camera is aimed with: one constant, so the two cannot be written the other way round.
  expect(scene([0, 0, 0])[2]).toBeLessThan(0);
  expect(LOOK[2]).toBeLessThan(0);
});

/**
 * How much of a run counts as recent, which is the window the rail's mark and the board's pulse are
 * both read from. It is a third of what is on screen with a floor, so a frame of four records still
 * says something about who is working rather than calling the whole space idle.
 */
test('the activity window is a third of the frame with a floor', () => {
  expect(workingWindow(0)).toBe(3);
  expect(workingWindow(6)).toBe(3);
  expect(workingWindow(8)).toBe(3);
  expect(workingWindow(30)).toBe(10);
  expect(workingWindow(52)).toBe(18);
});

test('a unit is working when it wrote in the window, and nothing is when nothing has', () => {
  const wrote = (who: string, at: number): Entry => ({
    kind: 'fact',
    at,
    origin: `${who}/cycle`,
    bytes: 48,
    cycle: at,
  });
  expect(workingSet([]).size).toBe(0);
  const run = [wrote('a', 0), wrote('b', 1), wrote('a', 2), wrote('c', 3), wrote('d', 4)];
  const working = workingSet(run);
  expect(working.has('d') && working.has('c'), 'the last few wrote most recently').toBe(true);
  expect(working.has('b'), 'the oldest record is outside the window').toBe(false);
});

/**
 * The three readings as the drive's own run ends them, which is the picture the rail was asked for: the
 * space's writers are its majority rather than a minority, four have gone quiet, and the six that have
 * written nothing are the two robots still on their stands, the hexapod waiting in the bay, and the three
 * people. It is pinned because the window is a dial, and a dial with no reading beside it is a number nobody
 * can argue with.
 */
test('the drive ends its run with twelve working, four idle and six offline', () => {
  const { bundle, events } = project_('drive');
  const model = buildModel(bundle.text ?? '', bundle);
  const world = worldOf(model, model.scenes.length, undefined, events);
  const records = events.filter((event) => event.kind !== 'claim');
  const working = workingSet(records);
  const wrote = new Set(records.map(writerOf));
  const stateOf = (id: string) =>
    !wrote.has(id) ? 'offline' : working.has(id) ? 'working' : 'idle';
  const count = (state: string) => world.standing.filter((unit) => stateOf(unit.id) === state).length;
  expect([count('working'), count('idle'), count('offline')]).toEqual([12, 4, 6]);
  // The unit that carries a reading of its own is offline until a turn is taken, because nothing it has done is in
  // the file: what it holds is declared and what it writes is what a turn produces.
  expect(world.standing.find((unit) => unit.id === 'spiderpi-1')?.holdsAt).toBe('spiderpi-1');
});

/**
 * The page's tokens are `oklch()`, which three.js cannot hold: it leaves the colour white and says so.
 * The board reads its ink through this conversion, so the four claims here are what keep the points on
 * the board the same colour as the legend beside them.
 */
test('an oklch token becomes a colour three.js can hold', () => {
  expect(oklchToHex('oklch(1 0 0)')).toBe('#ffffff');
  expect(oklchToHex('oklch(0 0 0)')).toBe('#000000');
  // The stylesheet's own fact token, which is a steel blue and must not come back white or grey.
  const fact = oklchToHex('oklch(0.7 0.09 240)');
  expect(fact).toMatch(/^#[0-9a-f]{6}$/);
  const [red, green, blue] = [1, 3, 5].map((at) => parseInt((fact ?? '').slice(at, at + 2), 16));
  expect(blue, 'fact is blue before it is red').toBeGreaterThan(red);
  expect(green, 'fact is green before it is red').toBeGreaterThan(red);
  // Something that is not oklch is left alone rather than guessed at.
  expect(oklchToHex('#22d3ee')).toBeNull();
});

test('the fitted view holds the whole space, and facing a unit puts it in the middle', () => {
  for (const document of board.projects) {
    const { bundle, events } = project_(document.id);
    const model = buildModel(bundle.text ?? '', bundle);
    const world = worldOf(model, model.scenes.length, undefined, events);
    const marks = world.standing.map((unit) => placed(unit.at, world.aspect, world.sector));
    const az = marks.map((point) => Math.atan2(point[0], -point[2]));
    // The units span the patch the place takes rather than sitting on one bearing of it: the spread is most
    // of the arc the place's own width is stretched over, which is what makes it a space and not a line.
    //
    // A place with two members is a row, whatever its patch: the layout puts them side by side because two units are one
    // column of a grid that is one row deep. That is the arrangement, not a line the reading fell into, so the rule is
    // held to the places whose grid has more than one row to spread them over.
    const patch = (ARC / 2) * (Math.PI / 180);
    if (marks.length > 2) {
      expect(
        Math.max(...az) - Math.min(...az),
        `${document.id} is a space rather than a line`,
      ).toBeGreaterThan(patch * 0.6);
    }

    for (const [width, height] of FRAMES) {
      const view = fitView(marks, width, height, 1.18, world.sector);
      expect(view.fov, `${document.id} at ${width}x${height} fits in a sane frame`).toBeGreaterThanOrEqual(
        20,
      );
      for (const [index, unit] of world.standing.entries()) {
        const [x, y, depth] = project(marks[index], width, height, view);
        const where = `${unit.id} at ${width}x${height}`;
        expect(depth, `${where} is in front of the pilot`).toBeGreaterThan(0);
        expect(x, `${where} is across the frame`).toBeGreaterThanOrEqual(0);
        expect(x, `${where} is across the frame`).toBeLessThanOrEqual(width);
        expect(y, `${where} is up the frame`).toBeGreaterThanOrEqual(0);
        expect(y, `${where} is up the frame`).toBeLessThanOrEqual(height);

        // And facing one is what a pick does: it comes to the middle of the frame.
        const aim = { ...aimAt(marks[index]), fov: view.fov };
        expect(project(marks[index], width, height, aim)[0], `${unit.id} when faced`).toBeCloseTo(
          width / 2,
          4,
        );
        expect(project(marks[index], width, height, aim)[1], `${unit.id} when faced`).toBeCloseTo(
          height / 2,
          4,
        );
      }
    }
  }
});

test('the board and the plan agree about across and about up', () => {
  const { bundle, events } = project_('drive');
  const model = buildModel(bundle.text ?? '', bundle);
  const world = worldOf(model, model.scenes.length, undefined, events);
  const drawn = world.standing.map((unit) => {
    const where = scene(unit.at, world.aspect);
    return {
      id: unit.id,
      ground: unit.at,
      // How far the pilot has turned to look at the unit. A mark further round the shell is seen at
      // more of an angle, and that angle is the one thing the plan has no counterpart for.
      azimuth: Math.atan2(where[0], where[2]),
      mark: project(where, 860, 435),
    };
  });

  // Only what the pilot is facing. A unit past the horizon has no left or right in the plan's sense at
  // all: it is behind the eye, and the projection of a point behind the eye is on the far side of the
  // frame, which is a property of standing inside a space rather than a defect.
  const front = drawn.filter((unit) => unit.mark[2] > 0);
  expect(front.length, 'most of the space is in front of the pilot at rest').toBeGreaterThan(3);
  for (const a of front) {
    for (const b of front) {
      if (a.ground[0] < b.ground[0]) expect(a.mark[0], `${a.id} is left of ${b.id}`).toBeLessThan(b.mark[0]);
      if (a.ground[0] > b.ground[0]) expect(a.mark[0], `${a.id} is right of ${b.id}`).toBeGreaterThan(b.mark[0]);
      // Up the frame is the plan's own y, for two units the pilot looks at in nearly the same
      // direction. Turned far apart, perspective foreshortens the far one and the plan's vertical is
      // no longer the only thing between them, which is a property of standing inside the space.
      if (Math.abs(a.azimuth - b.azimuth) > 0.25) continue;
      if (a.ground[1] < b.ground[1]) expect(a.mark[1], `${a.id} is above ${b.id}`).toBeLessThan(b.mark[1]);
      if (a.ground[1] > b.ground[1]) expect(a.mark[1], `${a.id} is below ${b.id}`).toBeGreaterThan(b.mark[1]);
    }
  }
});

test('the frame is what is in front of the pilot, and the space is what the frame holds', () => {
  const { bundle, events } = project_('drive');
  const model = buildModel(bundle.text ?? '', bundle);
  const world = worldOf(model, model.scenes.length, undefined, events);
  const marks = world.standing.map((unit) => scene(unit.at, world.aspect));
  const width = 860;
  const height = 435;
  // Zoomed in, the frame holds part of the space and the parts outside it are what the pilot turns and
  // widens to reach. Fitted, it holds all of it. Both are the same projection and the same frame.
  const close = { ...fitView(marks, width, height), fov: 8 };
  const fitted = fitView(marks, width, height);
  const inside = (view: { yaw: number; pitch: number; fov: number }) =>
    marks.filter((point, index) => {
      const [x, y, depth] = project(point, width, height, view);
      return depth > 0 && x > 0 && x < width && y > 0 && y < height && marks.length > index;
    }).length;
  expect(inside(fitted), 'the fitted frame holds the space').toBe(marks.length);
  expect(inside(close), 'and a narrow one holds part of it').toBeLessThan(marks.length);
});

test('a place is the same space whatever shape the frame is', () => {
  // The frame's own aspect has no say in where a unit stands: the mapping reads the place's aspect, so a
  // unit at the place's own edge is at the same angle on a wide window and a narrow one. Fitted to the
  // frame instead, resizing would move every unit, which is what the pilot would be learning.
  const { bundle, events } = project_('drive');
  const model = buildModel(bundle.text ?? '', bundle);
  const world = worldOf(model, model.scenes.length, undefined, events);
  for (const unit of world.standing) {
    const aim = { ...aimAt(scene(unit.at, world.aspect)), fov: 52 };
    for (const [width, height] of FRAMES) {
      const where = scene(unit.at, world.aspect);
      const [x, y] = project(where, width, height, aim);
      expect(x, `${unit.id} is at the middle across at ${width}x${height}`).toBeCloseTo(width / 2, 4);
      expect(y, `${unit.id} is at the middle up at ${width}x${height}`).toBeCloseTo(height / 2, 4);
    }
  }
});

test('a picture is the surface a ground is, with its own reading on its vertices', () => {
  // A window's picture and a field's ground are the same kind of thing, a patch of the shell, and they are built from
  // one triangulation: what tells them apart is that a medium's bytes are read in their own coordinates. The coupling
  // is the vertex order, which is silent when it is wrong, so it is held here.
  const patch = patchOf([0, 0], [1, 0.6]);
  const grid = patchGrid(patch);
  const [across, up] = patch.quads;
  const ground = surface(grid, across, up);
  const drawn = picture(grid, across, up);
  expect(drawn.getAttribute('position').array, 'the same surface').toEqual(ground.getAttribute('position').array);
  const uv = drawn.getAttribute('uv');
  expect(uv.count, 'a reading a vertex').toBe(drawn.getAttribute('position').count);
  const us: number[] = [];
  const vs: number[] = [];
  for (let index = 0; index < uv.count; index += 1) {
    us.push(uv.getX(index));
    vs.push(uv.getY(index));
  }
  expect([Math.min(...us), Math.max(...us)], 'across runs across the picture').toEqual([0, 1]);
  expect([Math.min(...vs), Math.max(...vs)], 'and up runs up it').toEqual([0, 1]);
  // The first vertex is the patch's own top left, and the vertex beside it is the column to the right of it: so the
  // picture is read from its own left to its own right and from its top down, which is the way a medium is written and
  // the way the plane it used to be drawn as was read.
  expect([uv.getX(0), uv.getY(0)]).toEqual([0, 1]);
  // The reading is a buffer of single floats, which is why these are held to six places and not to nine.
  expect(uv.getX(1)).toBeCloseTo(1 / across, 6);
  for (const [index, point] of [grid[0], patchAt(patch, 1, 0)].entries()) {
    const position = drawn.getAttribute('position');
    expect(position.getX(index)).toBeCloseTo(point[0], 6);
    expect(position.getY(index)).toBeCloseTo(point[1], 6);
  }
});

test('a dashed line is given the distance along each segment, which is what a dash is read from', () => {
  // Three.js reads a dash pattern off a vertex attribute and not off the geometry's lengths, so a line
  // handed to a dashed material without one draws solid. It is silent when it is wrong, which is why it
  // is asserted rather than looked at.
  const geometry = dashes(
    segments([
      [
        [0, 0, 0],
        [3, 4, 0],
      ],
      [
        [0, 0, 0],
        [0, 0, 0],
      ],
    ]),
  );
  const distance = geometry.getAttribute('lineDistance');
  expect(distance.count, 'one length a vertex').toBe(4);
  expect([distance.getX(0), distance.getX(1)], 'a segment starts at nought and ends at its length').toEqual([
    0, 5,
  ]);
  expect([distance.getX(2), distance.getX(3)], 'and a segment of no length is nought either side').toEqual([
    0, 0,
  ]);
});

test('a point of the frame is read back to the place own floor, which is what a drag of a member means', () => {
  // The round trip through the board's own projection and its inverse, over a place's whole floor: a drag is only a move
  // if the point under the pointer is the point the unit is put at, and this arithmetic is the one thing here that fails
  // silently. Each case is a place standing somewhere else on the shell, seen from a view that holds it, because what is
  // read back is what is on screen: a mark behind the pilot projects through the middle and comes back as the point in
  // front of them, which is a reading of the frame and not of the place.
  const size: [number, number] = [754, 694];
  const aspect = 520 / 176;
  const at = (degrees: number) => (degrees * Math.PI) / 180;
  const cases: { sector: [number, number]; view: { yaw: number; pitch: number; fov: number } }[] = [
    { sector: [0, 0], view: { yaw: 0, pitch: 0, fov: 52 } },
    { sector: [at(48), at(48)], view: { yaw: at(48), pitch: at(48), fov: 52 } },
    { sector: [at(-120), at(20)], view: { yaw: at(-120), pitch: at(20), fov: 52 } },
    { sector: [at(48), at(48)], view: { yaw: at(48) + 0.31, pitch: at(48) - 0.22, fov: 34.3 } },
  ];
  const floor: [number, number, number][] = [
    [0, 0, 0],
    [-1.2, 0.3, 0],
    [1.1, -0.4, 0],
    [0.4, 0.46, 0],
  ];

  for (const { sector, view } of cases) {
    for (const point of floor) {
      const [x, y, depth] = project(placed(point, aspect, sector), size[0], size[1], view);
      expect(depth, `${point.join(',')} is in front of the pilot, which is what is read back`).toBeGreaterThan(0);
      const back = boardAt([x, y], size, view, aspect, sector);
      expect(back[0], `x of ${point.join(',')} at ${sector.join(',')}`).toBeCloseTo(point[0], 6);
      expect(back[1], `y of ${point.join(',')} at ${sector.join(',')}`).toBeCloseTo(point[1], 6);
    }
  }
});

test('a pixel is read as one direction of the floor, so a drag goes the way the hand did', () => {
  // What is held is the reading and not a rate: a pixel across the frame is the pilot's right and a pixel down it is down
  // the floor, and the middle of the frame is the place's own middle.
  const size: [number, number] = [754, 694];
  const aspect = 520 / 176;
  const view = { yaw: 0, pitch: 0, fov: 52 };
  const middle = boardAt([size[0] / 2, size[1] / 2], size, view, aspect);
  expect(middle[0], 'the middle of the frame is the middle of the floor').toBeCloseTo(0, 6);
  expect(middle[1]).toBeCloseTo(0, 6);

  const right = boardAt([size[0] / 2 + 120, size[1] / 2], size, view, aspect);
  expect(right[0], 'a pixel across is the pilot right').toBeGreaterThan(0);
  const down = boardAt([size[0] / 2, size[1] / 2 + 120], size, view, aspect);
  // The place's own y grows downward in the frame and not up it: a place further down the pilot's view is a larger y, which
  // is what makes a drag downward move a unit downward rather than upward.
  expect(down[1], 'and a pixel down the frame is further down the place').toBeGreaterThan(0);
});
