// A view, held to what one is: a patch of the shell's own surface standing at a bearing, with a press that picks
// the entity whose view it is and a drag that moves it across the surface.
//
// Where a view stands is the one arithmetic the whole feature rests on, so it is held here: a bearing written
// into a point and read back out, the inverse of the projection the board is drawn with, the place a view takes
// when the pilot has not moved it, and the offset a drag lands on. What a view keeps of its own is only the
// offset, the size, the fold and the stack, so the source of a view and the entity it belongs to are read from
// the catalogue and from the space.
//
// Resizing is held here too, and it is the one reading that is in the frame's own pixels: the size a drag lands on
// has to be the size the patch is drawn at, so the test is written against `cellAcross` rather than against angles.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';

import { bundleOf, type ProjectDocument } from '@ssccsorg/skene-frame/lib/project';

import { GRATICULE, SHELL, bearingAt, bearingGap, bearingOf, cellAcross, edgeAt, patchAt, patchGrid, patchOf, patchRim, placed, project, shellAt, spreadOnEdge } from '@ssccsorg/skene-board';
import { fillsIn, standing, viewsIn } from '@ssccsorg/skene-frame/lib/carried';
import type { Camera, CarriedView, Place } from '@ssccsorg/skene-kernel';
import {
  CELL_CEILING,
  CELL_FLOOR,
  HANDLE,
  HANDLE_GAP,
  MARK,
  MARK_INSET,
  anchorOf,
  boxOf,
  clearOffset,
  clipped,
  covering,
  dragged,
  gripOf,
  handleOf,
  held,
  leaderPath,
  patchBox,
  patchHalf,
  readingOf,
  roomOf,
  shifted,
  sized,
  viewBearing,
  type FrameBox,
} from '@ssccsorg/skene-board';
import { useViews } from '@ssccsorg/skene-frame/stores/views';

const reset = () => useViews.setState({ views: [], top: 0 });
const open = (id: string, kind?: 'media' | 'map' | 'edit' | 'unknown') => useViews.getState().open(id, kind);

/** The frame the board is drawn in, and the field the fitted view opens at. */
const FRAME: [number, number] = [754, 694];
const FOV = 34.3;
const LOOK = { yaw: 0, pitch: 0, fov: FOV };
const ROOT = fileURLToPath(new URL('../', import.meta.url));
// The demonstration ships no footage while the clips are placeholders, so the views these tests hold are read from the
// board as it was when it carried them. The machinery is what is under test; the deployment's content is not.
const board = JSON.parse(readFileSync(`${ROOT}tests/fixtures/projects-with-footage.json`, 'utf8')) as { projects: ProjectDocument[] };

/**
 * The views one entity carries, and the one a window is named for.
 *
 * The frame holds the views and no longer filters one kind out of them: which kinds fill the room is a kind's own
 * declaration, and which views belong to an entity is a question over the list.
 */
const carriedBy = (views: CarriedView[], origin: string) => views.filter((each) => each.origin === origin);
const viewNamed = (views: CarriedView[], id: string) => views.find((each) => each.id === id);

/**
 * The cameras the demonstration has, which are the drive's own declaration and not a constant in the app.
 *
 * They are read out of the board file the way the space reads them, through the place that carries them, so what the
 * assertions below hold is that a project which declares cameras is what puts windows in a space.
 */
const CAMERAS = fillsIn(
  bundleOf(board.projects.find((each) => each.id === 'drive') as ProjectDocument, board.projects).place,
).filter((view): view is Camera => view.kind === 'media');

/** Two bearings, close enough to stand together and far enough to be told apart. */
const ONE: [number, number] = [0, 0];
const OTHER: [number, number] = [0.2, 0.1];

test('a camera is carried by an entity, and an entity may carry more than one', () => {
  expect(CAMERAS.length, 'two demo cameras are placed').toBe(2);
  for (const camera of CAMERAS) {
    expect(viewNamed(CAMERAS, camera.id), `${camera.id} is its own camera`).toBe(camera);
    // A camera inside a body is carried by another entity, which is the containment this keeps.
    expect(camera.origin, `${camera.id} is carried by an entity`).not.toBe('');
    expect(standing(camera), 'the demo cameras are carried inside a body').toBe(false);
    // Same-origin, because WebGL will not upload a video the canvas cannot read back.
    expect(camera.src, `${camera.id} is served beside the page`).toMatch(/^\/media\//);
    expect(camera.cells[0], `${camera.id} covers its own ground`).toBeGreaterThan(0);
    expect(camera.cells[1]).toBeGreaterThan(0);
  }
  // The relation is one to many, which is why what answers it is a list and why a window is not an entity.
  expect(carriedBy(CAMERAS, 'maintenance-robot-1').map((camera) => camera.id)).toEqual(['camera-1']);
  expect(carriedBy(CAMERAS, 'servo-drive-1'), 'an entity with no camera carries none').toEqual([]);
  // And a camera that stands in the space as an entity of its own is carried by itself.
  expect(standing({ id: 'vision-camera-1', kind: 'media', origin: 'vision-camera-1', src: '/x.mp4', cells: [1, 1] })).toBe(true);
});

test('a place carries every view it declares, and only footage becomes a camera', () => {
  // A view of another kind is still a view the member shows: the panel draws it, and the shell has no patch for it
  // because there are no bytes to put on one. The distinction is held here so neither side has to guess at a kind.
  const place: Place = {
    view: [0, 0, 100, 100],
    units: {
      'drone-1': {
        views: [
          { id: 'drone-1-eye', src: '/media/robot_1.mp4', cells: [1, 0.6] },
          { id: 'drone-1-map', kind: 'map', cells: [1, 1] },
          { id: 'drone-1-chart', kind: 'chart', cells: [1, 1] },
        ],
        at: {},
      },
    },
  };
  expect(viewsIn(place).map((view) => [view.id, view.kind])).toEqual([
    ['drone-1-eye', 'media'],
    ['drone-1-map', 'map'],
    ['drone-1-chart', 'unknown'],
  ]);
  expect(fillsIn(place).map((camera) => camera.id), 'only the footage is a camera').toEqual(['drone-1-eye']);
});

test('a view opens once, folds away and comes back, and is lost when it is closed', () => {
  reset();
  open(CAMERAS[0].id);
  expect(useViews.getState().views.map((view) => view.id)).toEqual([CAMERAS[0].id]);
  expect(useViews.getState().views[0].offset, 'a view the pilot has not moved has no offset').toBeNull();
  expect(useViews.getState().views[0].size, 'and it is the size the camera declares').toBeNull();

  // Opening a camera that is already open is bringing its window to the front, not putting a second one up.
  open(CAMERAS[0].id);
  expect(useViews.getState().views.length).toBe(1);

  useViews.getState().fold(CAMERAS[0].id);
  expect(useViews.getState().views[0].folded, 'a folded view is its own bar and no patch').toBe(true);
  useViews.getState().fold(CAMERAS[0].id);
  expect(useViews.getState().views[0].folded).toBe(false);

  useViews.getState().close(CAMERAS[0].id);
  expect(useViews.getState().views).toEqual([]);
});

test('a press brings a bar to the front, and the stack is the only thing kept for it', () => {
  reset();
  const { raise } = useViews.getState();
  open(CAMERAS[0].id);
  open(CAMERAS[1].id);
  const front = () => {
    const views = [...useViews.getState().views].sort((one, other) => other.z - one.z);
    return views[0].id;
  };
  expect(front(), 'the last one opened is in front').toBe(CAMERAS[1].id);
  raise(CAMERAS[0].id);
  expect(front(), 'the pressed one is in front').toBe(CAMERAS[0].id);
  // A press on the bar already in front is not a change, so the stack does not drift with it.
  const before = useViews.getState().top;
  raise(CAMERAS[0].id);
  expect(useViews.getState().top).toBe(before);
});

test('a bearing is written into a point and read back out, and the projection undoes itself', () => {
  const bearing: [number, number] = [0.4, -0.25];
  // The gap between a bearing and itself is nought, read through a cosine that is flat there, so what is held
  // is that it is beneath the precision of the projection rather than that it is exactly nought.
  expect(bearingGap(bearing, bearing), 'a bearing is its own direction').toBeLessThan(1e-6);
  // A point of the shell projects to the frame and the frame reads back to the bearing it came from, which is
  // what lets a drag across the page mean a place on the shell.
  const [x, y] = project(shellAt(bearing), FRAME[0], FRAME[1], LOOK);
  const back = bearingAt([x, y], FRAME, LOOK);
  expect(bearingGap(back, bearing), 'the frame gives the bearing back').toBeLessThan(1e-6);
  // And the same frame position reads the same bearing again, because a place here is a direction and not a
  // distance: the distance is not read at all, so there is nothing for two distances to disagree about.
  const again = bearingAt([x, y], FRAME, LOOK);
  expect(again[0]).toBe(back[0]);
  expect(again[1]).toBe(back[1]);
});

test('a view stands where the pilot put it, and a drag moves it by the pointer own travel', () => {
  const unit: [number, number] = [0.1, -0.05];
  const shiftedBy = shifted(unit, [0.3, 0.2]);
  expect(shiftedBy[0]).toBeCloseTo(0.4, 9);
  expect(shiftedBy[1]).toBeCloseTo(0.15, 9);
  // A drag of the patch by so many pixels moves it by the angle those pixels are worth at its own place, which
  // is what `bearingAt` reads: the place it lands on is the place under the pointer.
  const offset = dragged([400, 300], [60, 40], FRAME, LOOK, unit);
  const landed = bearingAt([460, 340], FRAME, LOOK);
  expect(bearingGap(shifted(unit, offset), landed), 'the patch landed under the pointer').toBeLessThan(1e-6);
});

test('a view the pilot has not moved stands clear of the marks, or as clear as the shell allows', () => {
  const half = patchHalf([1, 0.6]);
  expect(half[0], 'a patch is half a cell across').toBeCloseTo(GRATICULE / 2, 9);
  expect(half[1]).toBeCloseTo((GRATICULE * 0.6) / 2, 9);

  // An empty field: the view stands on its own unit, because there is nothing there to stand off.
  expect(clearOffset(ONE, half, [])).toEqual([0, 0]);
  expect(covering(ONE, half, []), 'nothing is under it').toBe(0);

  // A field with a mark on the unit and one some way off: the view steps off the crowded place, and what it
  // steps to is a place with nothing under it.
  const marks: [number, number][] = [ONE, [0.05, -0.03], [0.9, 0.4]];
  const offset = clearOffset(ONE, half, marks);
  expect(offset, 'it does not stand on its own unit').not.toEqual([0, 0]);
  expect(covering(shifted(ONE, offset), half, marks), 'and nothing is under it').toBe(0);

  // A unit walled in by its own neighbours: the near places are all taken and the search goes on outwards, so
  // what it finds is clear rather than near.
  const walled: [number, number][] = [ONE];
  for (let spoke = 0; spoke < 12; spoke += 1) {
    walled.push([0.12 * Math.cos(spoke), 0.12 * Math.sin(spoke)]);
  }
  const outside = clearOffset(ONE, half, walled);
  expect(covering(shifted(ONE, outside), half, walled), 'it found the room there is').toBe(0);
  expect(bearingGap(shifted(ONE, outside), ONE), 'and it went out to find it').toBeGreaterThan(0.12);

  // A field with nowhere clear at all: the search promises the clearest place it looked at, and that is the
  // whole of the promise. A field that grows past its views moves them as far as it can and no further.
  const everywhere = Array.from({ length: 31 * 31 }, (_, index): [number, number] => [
    ((index % 31) - 15) * 0.06,
    (Math.floor(index / 31) - 15) * 0.06,
  ]);
  const best = clearOffset(ONE, half, everywhere);
  expect(covering(shifted(ONE, best), half, everywhere)).toBeLessThanOrEqual(
    covering(ONE, half, everywhere),
  );
});

test('a view stands at its own unit until the pilot moves it, and then at its offset', () => {
  const half = patchHalf([1, 0.6]);
  const marks: [number, number][] = [ONE, [0.05, -0.03]];
  expect(viewBearing(null, ONE, half, marks), 'not moved, so the clear place').toEqual(
    shifted(ONE, clearOffset(ONE, half, marks)),
  );
  expect(viewBearing(OTHER, ONE, half, marks), 'moved, so exactly where it was put').toEqual(
    shifted(ONE, OTHER),
  );
  expect(shellAt([0, 0])[2], 'the shell is written with three.js own axes').toBeCloseTo(-SHELL, 9);
});

test('one cell of the graticule is its own angle over the field the frame holds', () => {
  expect(GRATICULE, 'the cage is drawn at the step the patches are sized by').toBeLessThan(Math.PI / 8);
  expect(cellAcross(60, 400)).toBeCloseTo((Math.tan(GRATICULE) / Math.tan(Math.PI / 6)) * 200, 9);
  expect(cellAcross(90, 400), 'a wider field is a smaller cell of pixels').toBeLessThan(cellAcross(60, 400));
  expect(cellAcross(60, 800), 'a taller frame is a larger cell of pixels').toBeCloseTo(cellAcross(60, 400) * 2, 9);
  // A patch is sized by the same step rather than by the frame, which is what makes it part of the shell.
  for (const camera of CAMERAS) {
    const across = 2 * SHELL * Math.tan((GRATICULE * camera.cells[0]) / 2);
    expect(across, `${camera.id} is a patch of the shell and not of the page`).toBeGreaterThan(0);
    expect(across).toBeLessThan(SHELL);
  }
});

test('a unit with a view is reached by asking about the unit, and by nothing else', () => {
  expect(carriedBy(CAMERAS, CAMERAS[1].origin)[0].id).toBe(CAMERAS[1].id);
  expect(carriedBy(CAMERAS, 'servo-drive-1'), 'an entity with no camera has none to open').toEqual([]);
  expect(viewNamed(CAMERAS, 'nothing'), 'a camera that is not carried has no window to be made from').toBeUndefined();
  expect(placed([0, 0, 0], 2)).toEqual([0, 0, -SHELL]);
});

test('a view the pilot has sized keeps the size they gave it', () => {
  reset();
  open(CAMERAS[0].id);
  useViews.getState().resize(CAMERAS[0].id, [1.4, 0.9]);
  expect(useViews.getState().views[0].size, 'a size the pilot gave is a thing they said').toEqual([1.4, 0.9]);
  // And it survives a fold, because folding a window is not resizing it.
  useViews.getState().fold(CAMERAS[0].id);
  expect(useViews.getState().views[0].size).toEqual([1.4, 0.9]);
  // Reading the space again is what forgets it, along with everything else the pilot did.
  useViews.getState().reset();
  expect(useViews.getState().views).toEqual([]);
});

test('a window takes the kind the place declares, and opening it again corrects one kept from before', () => {
  reset();
  // The browser keeps a window across a reload, and a map opened before this build could read its kind was kept as
  // footage. The place is the answer to what the view is, so the window is corrected where it is opened.
  open('array-map', 'media');
  expect(useViews.getState().views[0].kind).toBe('media');
  open('array-map', 'map');
  expect(useViews.getState().views[0].kind).toBe('map');
  expect(useViews.getState().views, 'a window is one thing and opening it again does not add another').toHaveLength(1);
});

test('a picture is a patch of the shell, and its own box is the one its controls are laid on', () => {
  const cells: [number, number] = [1, 0.6];
  const place: [number, number] = [0, 0];
  const patch = patchOf(place, cells);
  // Every vertex stands at the shell's own radius: the picture lies on the surface the room is, rather than being a
  // card held in front of it.
  for (const point of patchGrid(patch)) {
    expect(Math.hypot(point[0], point[1], point[2]), 'a vertex on the shell').toBeCloseTo(SHELL, 9);
  }
  // Its own middle is the place it stands at, and its own corners are the angles its own cells are worth.
  const middle = patchAt(patch, patch.quads[0] / 2, patch.quads[1] / 2);
  expect(Math.hypot(middle[0], middle[1], middle[2]), 'its middle is the shell').toBeCloseTo(SHELL, 9);
  expect(middle[2], 'and it stands where it says').toBeCloseTo(-SHELL, 9);
  // A tangent-plane rectangle cannot also be a spherical rectangle: its edges stand at the angles its own cells are
  // worth, and its corners reach a shade past them, which is what keeps every straight line of the picture straight.
  expect(
    Math.asin(patchAt(patch, patch.quads[0] / 2, 0)[1] / SHELL),
    'its top edge is half its own height above its middle',
  ).toBeCloseTo((cells[1] * GRATICULE) / 2, 6);
  const side = patchAt(patch, 0, patch.quads[1] / 2);
  expect(Math.abs(Math.atan2(side[0], -side[2])), 'and its side edge is half its own width across').toBeCloseTo(
    (cells[0] * GRATICULE) / 2,
    6,
  );
  // The box its press target, its pin and its grip are laid on is the projection of its own rim, and on the middle of
  // the frame that box is the reading a cell of the page is worth, which is what a drag is measured in.
  const box = patchBox(patch, FRAME, LOOK);
  const cell = cellAcross(LOOK.fov, FRAME[1]);
  expect(Math.abs(box.width / (cell * cells[0]) - 1), 'the box is the picture own width').toBeLessThan(0.02);
  expect(Math.abs(box.height / (cell * cells[1]) - 1), 'and its own height').toBeLessThan(0.02);
  for (const point of patchRim(patch)) {
    const [x, y] = project(point, FRAME[0], FRAME[1], LOOK);
    expect(x).toBeGreaterThanOrEqual(box.left - 1e-6);
    expect(x).toBeLessThanOrEqual(box.left + box.width + 1e-6);
    expect(y).toBeGreaterThanOrEqual(box.top - 1e-6);
    expect(y).toBeLessThanOrEqual(box.top + box.height + 1e-6);
  }
  // A patch sized up is cut more finely, so its own curve stays a curve rather than a chord across it.
  expect(patchOf(place, [3, 2]).quads[0], 'a wider picture, more cuts').toBeGreaterThan(patch.quads[0]);
});

test('a window is a quad of the room own lines, and this mapping must not change', () => {
  // The anchor for the one rule a window on the shell is drawn by: the picture's own coordinates are the room's. One
  // column stands at one azimuth, one row at one elevation, and every point of the picture is on the shell at that pair.
  // So a window's four edges are two meridians and two parallels, which are the lines the graticule is drawn with, its
  // bottom edge is the parallel it stands on, and the picture bends with the room under it.
  //
  // The pilot found what this rule excludes. A patch read from a plane tangent at its middle keeps a picture's own rows
  // straight, and puts its edges on great circles, which cross every parallel the room draws: the gap between a
  // picture's bottom edge and the line under it is what the pilot marked out. A flat card and a grid around the patch's
  // own pole fail the same way. Every kind of window is drawn by this mapping, a video and a map being one patch with a
  // different texture, so no window may move these two numbers off the room's own.
  const sizes: [number, number][] = [CELL_FLOOR, [1, 0.6], [3, 2], CELL_CEILING];
  const places: [number, number][] = [
    [0, 0],
    [0.5, -0.3],
    [-2.1, 0.7],
    [1.2, -1.05],
    [0.2, 1.3],
  ];
  for (const cells of sizes) {
    for (const place of places) {
      const patch = patchOf(place, cells);
      const [across, up] = patch.quads;
      // A patch cut at a pole keeps its rows on the room's parallels and crowds them between the cut and the pole, so
      // the elevation a row stands at is read from the patch's own low edge rather than from the middle.
      const low = Math.max(place[1] - (cells[1] * GRATICULE) / 2, -Math.PI / 2);
      const high = Math.min(place[1] + (cells[1] * GRATICULE) / 2, Math.PI / 2);
      for (let row = 0; row <= up; row += 1) {
        const elevation = low + (1 - row / up) * (high - low);
        for (let column = 0; column <= across; column += 1) {
          const azimuth = place[0] + (column / across - 0.5) * cells[0] * GRATICULE;
          const point = patchAt(patch, column, row);
          const where = `${cells} at ${place}, column ${column} of ${across}, row ${row} of ${up}`;
          expect(Math.hypot(point[0], point[1], point[2]), `on the shell: ${where}`).toBeCloseTo(SHELL, 9);
          expect(Math.asin(point[1] / SHELL), `its own elevation: ${where}`).toBeCloseTo(elevation, 9);
          expect(Math.atan2(point[0], -point[2]), `its own azimuth: ${where}`).toBeCloseTo(azimuth, 9);
        }
      }
    }
  }
});

test('a box is its own middle and its own size', () => {
  const box = boxOf([400, 300], [190, 114]);
  expect(box.left).toBeCloseTo(305, 9);
  expect(box.top).toBeCloseTo(243, 9);
  expect(box.width).toBe(190);
  expect(box.height).toBe(114);
});

test('the pin stands clear of the window, at the end its own entity is on', () => {
  const box = boxOf([400, 300], [190, 114]);
  // The entity above and to the left of the window's own middle: the pin goes above the window and takes its
  // left end.
  const above = handleOf(box, [310, 100]);
  expect(above.top + above.height, 'the pin bottom is the gap above the window').toBeCloseTo(
    box.top - HANDLE_GAP,
    9,
  );
  expect(above.left, 'and it takes the end of the window its entity is on').toBeCloseTo(box.left, 9);
  // The entity above and to the right: the same edge of the window, the other end of it.
  const right = handleOf(box, [480, 100]);
  expect(right.left).toBeCloseTo(box.left + box.width - HANDLE[0], 9);
  // The entity below: the pin goes below it, by the same gap.
  const below = handleOf(box, [310, 700]);
  expect(below.top, 'the pin top is the gap below the window').toBeCloseTo(box.top + box.height + HANDLE_GAP, 9);
  // Whichever side it is on, it is never over the picture: a control over the thing the pilot is looking at
  // hides the thing it controls.
  for (const pin of [above, right, below]) {
    expect(pin.top + pin.height <= box.top || pin.top >= box.top + box.height, 'clear of the picture').toBe(true);
  }
  // A pin is a size of its own, and it is the pin's at either size of window: a wide window does not carry a wider
  // one, and a window narrower than the pin still carries all of it, because the two buttons and the name are what
  // the pin is and a window's own width is not.
  expect(handleOf(boxOf([400, 300], [520, 114]), [400, 100]).width).toBe(HANDLE[0]);
  expect(handleOf(boxOf([400, 300], [100, 60]), [400, 100]).width).toBe(HANDLE[0]);
});

test('a drag anchored on the place a window stands at lands exactly where the hand went', () => {
  const frame: [number, number] = [754, 665];
  const unit: [number, number] = [0.12, -0.04];
  const place = viewBearing(null, unit, patchHalf([1, 0.6]), [], 'camera-1');
  const anchor: [number, number] = [
    project(shellAt(place), frame[0], frame[1], LOOK)[0],
    project(shellAt(place), frame[0], frame[1], LOOK)[1],
  ];
  const delta: [number, number] = [140, -90];
  const landed = (from: [number, number]) => {
    const at = project(shellAt(shifted(unit, dragged(from, delta, frame, LOOK, unit))), frame[0], frame[1], LOOK);
    return [at[0], at[1]] as [number, number];
  };
  // The projection is read back out by the same arithmetic it was written with, so an anchor on the window's own place
  // puts the window exactly on the pointer, however far from the middle of the frame the window has been carried.
  expect(landed(anchor)[0], 'exactly by the travel across').toBeCloseTo(anchor[0] + delta[0], 6);
  expect(landed(anchor)[1], 'and exactly by it down').toBeCloseTo(anchor[1] + delta[1], 6);
  // Anchored anywhere else on the window it lands by the travel plus wherever that anchor stood off the place, which is
  // what the middle of the box is: the box is the projection of the patch's own rim, and a patch off the middle of the
  // frame is seen obliquely, so the middle of its box is not the place the window stands at.
  const beside: [number, number] = [anchor[0] + 7, anchor[1] - 11];
  expect(landed(beside)[0], 'anchored beside the place, the window lands beside it').not.toBeCloseTo(
    anchor[0] + delta[0],
    1,
  );
});

test('the part of a window the frame draws is the part of it that can be pressed', () => {
  const size: [number, number] = [754, 665];
  const box = boxOf([400, 300], [190, 114]);
  expect(clipped(box, size), 'a window clear of every edge is all of itself').toEqual(box);
  expect(clipped(boxOf([95, 57], [190, 114]), size), 'and one touching the frame own corner loses nothing').toEqual({
    left: 0,
    top: 0,
    width: 190,
    height: 114,
  });
  // Half over an edge: what is on the board is the part on it, which is the part a press lands on. A window the pilot is
  // carrying over an edge keeps the hand that is carrying it, so this is what makes a drag survive the edge.
  expect(clipped(boxOf([-40, 300], [190, 114]), size), 'half over the left edge').toEqual({
    left: 0,
    top: 243,
    width: 55,
    height: 114,
  });
  expect(clipped(boxOf([786, 300], [190, 114]), size), 'half over the right edge').toEqual({
    left: 754 - 63,
    top: 243,
    width: 63,
    height: 114,
  });
  expect(clipped(boxOf([400, -35], [190, 114]), size), 'half over the top edge').toEqual({
    left: 305,
    top: 0,
    width: 190,
    height: 22,
  });
  // And entirely past it: nothing of the window is drawn, so there is nothing on the board to press and its own icon is
  // all the pilot has of it.
  expect(clipped(boxOf([-400, 300], [190, 114]), size), 'entirely past the left edge').toBeNull();
  expect(clipped(boxOf([900, 300], [190, 114]), size), 'entirely past the right edge').toBeNull();
  expect(clipped(boxOf([400, 800], [190, 114]), size), 'entirely past the bottom edge').toBeNull();
  expect(clipped(boxOf([400, -200], [190, 114]), size), 'entirely past the top edge').toBeNull();
  // A frame measured before its first paint is a size of nothing, and a box projected there is a box of NaNs. Neither is
  // a place to draw, so the window has no target until the next render.
  expect(clipped({ left: NaN, top: 0, width: 10, height: 10 }, size), 'a box projected nowhere').toBeNull();
  expect(clipped(box, [Number.NaN, size[1]]), 'a frame measured as nothing').toBeNull();
});

test('a window and its pin are held inside the frame together', () => {
  const size: [number, number] = [754, 665];
  const box = boxOf([400, 300], [190, 114]);
  expect(held(box, size, 40), 'a window clear of every edge is held').toBe(true);
  expect(held(boxOf([20, 300], [190, 114]), size, 40), 'one past the left edge is not').toBe(false);
  // The frame is asked for the pin as well as the window, which is what keeps a control reachable: a window whose
  // pin stands above it needs the room above it that the pin takes.
  const high = boxOf([400, 60], [190, 114]);
  expect(held(high, size, 40), 'the window alone would be held').toBe(false);
});

test('a window at the rim keeps the grip that sizes it, and one carried past the edge does not', () => {
  const size: [number, number] = [754, 665];
  const grip = 16;
  // A wide view's place follows the entity that carries it, so a map can stand flush with the frame without the pilot
  // having moved it anywhere. Its corner is still on the board, so the control that sizes it is still reachable.
  expect(gripOf(boxOf([659, 300], [190, 114]), size, grip), 'a window flush with the right edge').toEqual([746, 349]);
  expect(gripOf(boxOf([95, 300], [190, 114]), size, grip), 'and one flush with the left edge').toEqual([182, 349]);
  // Carried over the edge, the corner is not on the board, and the grip is the window's own rim: it is not a control
  // that may be left hanging beside the window.
  expect(gripOf(boxOf([705, 300], [190, 114]), size, grip), 'a corner past the right edge').toBeNull();
  expect(gripOf(boxOf([400, 800], [190, 114]), size, grip), 'and a window wholly past the bottom').toBeNull();
});

test('a window the board draws nowhere is read by an icon, and one it draws at all is a window', () => {
  const size: [number, number] = [754, 665];
  const box = boxOf([400, 300], [190, 114]);
  const originAt: [number, number] = [200, 300];
  /** Whether the whole of a box is on the frame, which is what a control that is drawn there has to be. */
  const inside = (each: FrameBox | null) =>
    each !== null &&
    each.left >= -1e-6 &&
    each.top >= -1e-6 &&
    each.left + each.width <= size[0] + 1e-6 &&
    each.top + each.height <= size[1] + 1e-6;

  // A window on the frame, unfolded, is its patch and the bar beside it, and no icon at all: its own picture is what
  // the pilot has of it, so an icon would be a second control for one thing.
  const seen = readingOf({ folded: false, behind: false, at: [400, 300], box, originAt, size });
  expect(seen.box, 'the picture is drawn in the window own box').toEqual(box);
  expect(seen.handle, 'and the bar is the one `handleOf` gives it').toEqual(handleOf(box, originAt));
  expect(seen.mark, 'a window the board draws has no icon').toBeNull();

  // Put away: the board draws nothing of it, and what is left stands where the window itself stood. A folded window
  // keeps its place, because putting a thing away leaves it where it was.
  const folded = readingOf({ folded: true, behind: false, at: [400, 300], box, originAt, size });
  expect(folded.box, 'a folded window has no picture, so there is no box to draw one in').toBeNull();
  expect(folded.handle, 'and no bar, because its own icon carries its controls').toBeNull();
  expect(folded.mark?.at, 'the icon stands where the window stood').toEqual([400, 300]);
  expect(folded.mark?.turned, 'and a window that has not gone anywhere points nowhere').toBe(0);
  expect(folded.mark?.out, 'and it is not held on an edge, because it did not go past one').toBe(false);

  // Carried wholly past the frame: the board draws nothing of it either, and the icon is held on the edge it went past.
  const far = boxOf([900, 300], [190, 114]);
  const past = readingOf({ folded: false, behind: false, at: [900, 300], box: far, originAt, size });
  expect(past.box, 'the window keeps its own box, off the frame').toEqual(far);
  expect(past.handle).toBeNull();
  expect(past.mark?.at[0], 'held inside the right edge').toBeCloseTo(size[0] - MARK_INSET, 9);
  expect(past.mark?.out, 'and it is held on an edge, so its chevron has a direction to point').toBe(true);
  expect(Math.abs(past.mark?.turned ?? 0), 'pointing right, which is the way it went').toBeLessThan(
    Math.PI / 4,
  );

  // A window behind the pilot is the same reading, and its icon is held on the edge they must come round to rather than
  // on the one the projection mirrored it onto.
  const behind = readingOf({ folded: false, behind: true, at: [900, 300], box: far, originAt, size });
  expect(behind.mark?.at[0], 'mirrored to the edge the window is actually behind').toBeCloseTo(MARK_INSET, 9);
  // Even when its mirror lands on the frame, a window behind the pilot is its icon: the picture is not drawn, so a press
  // at the mirror would be a press on nothing the pilot can see.
  const mirrored = readingOf({
    folded: false,
    behind: true,
    at: [400, 300],
    box: boxOf([400, 300], [190, 114]),
    originAt,
    size,
  });
  expect(mirrored.mark, 'a window behind the pilot is its icon even with its mirror on the frame').not.toBeNull();
  expect(mirrored.handle, 'and it has no bar there to be pressed').toBeNull();

  // Any part of the picture drawn makes it a window again. Half over an edge is a window: what the pilot can see of it
  // is what they take hold of, and its own bar is held on the frame rather than left off it, because a control drawn
  // past the frame is a control the pilot cannot press.
  const half = readingOf({
    folded: false,
    behind: false,
    at: [400, 700],
    box: boxOf([400, 700], [190, 114]),
    originAt: [400, 800],
    size,
  });
  expect(half.mark, 'a window the board draws any part of has no icon').toBeNull();
  expect(half.handle, 'and it has its own bar').not.toBeNull();
  expect(inside(half.handle), 'the whole of which is on the frame, wherever the window has got to').toBe(true);

  // And a bar whose own place is on the frame is left where the window is, because a control that is clear of the edge
  // has nothing to be held on one for.
  const low = readingOf({
    folded: false,
    behind: false,
    at: [400, 700],
    box: boxOf([400, 700], [190, 114]),
    originAt: [400, 600],
    size,
  });
  expect(low.handle, 'a bar above a window hanging over the bottom edge').toEqual(
    handleOf(boxOf([400, 700], [190, 114]), [400, 600]),
  );

  // The two are one reading, which is what lets the frame's edge be one row of things rather than two kinds of thing.
  expect(folded.mark).not.toBeNull();
  expect(past.mark).not.toBeNull();
});

test('a reading taken before the frame is measured is nothing at all', () => {
  const unseen = readingOf({
    folded: false,
    behind: false,
    at: [NaN, NaN],
    box: boxOf([0, 0], [0, 0]),
    originAt: [NaN, NaN],
    size: [NaN, NaN],
  });
  expect(unseen).toEqual({ box: null, handle: null, mark: null });
});

test('the icon of a thing the frame does not hold is read whole, and inside the frame', () => {
  const size: [number, number] = [754, 665];
  // The icon is held by its own middle, so the room it needs past the point it is centred on is half of it. That is a
  // relation between two numbers and not a coincidence: an inset below half the icon is an icon half over the space, and
  // one above it is a control standing further from the edge than it has to.
  expect(MARK / 2, 'the inset holds the whole of the icon inside the frame').toBeLessThanOrEqual(MARK_INSET);
  for (const [x, y] of [
    [-4000, 0],
    [4000, 3000],
    [0, -4000],
    [-200, 900],
    [377, 332],
    [900, -900],
  ]) {
    for (const behind of [false, true]) {
      const at = edgeAt([x, y], behind, size, [MARK_INSET, MARK_INSET]).at;
      expect(at[0] - MARK / 2, 'the left of the icon').toBeGreaterThanOrEqual(0);
      expect(at[0] + MARK / 2, 'the right of it').toBeLessThanOrEqual(size[0]);
      expect(at[1] - MARK / 2, 'the top of it').toBeGreaterThanOrEqual(0);
      expect(at[1] + MARK / 2, 'the bottom of it').toBeLessThanOrEqual(size[1]);
    }
  }
});

test('the label of a control is written on the side of it the frame has room for', () => {
  const size: [number, number] = [754, 665];
  expect(roomOf([10, 10], size), 'a control in the top left has room to its right').toBe('right');
  expect(roomOf([size[0] - 10, 10], size), 'and one in the top right has room to its left').toBe('left');
  // Held on an edge, the side with room is the inside: a label is read whole, and the frame is what it may not leave.
  const corners: [number, number, 'left' | 'right' | 'top' | 'bottom'][] = [
    [MARK_INSET, 300, 'right'],
    [size[0] - MARK_INSET, 300, 'left'],
    [300, MARK_INSET, 'bottom'],
    [300, size[1] - MARK_INSET, 'top'],
  ];
  for (const [x, y, side] of corners) {
    expect(roomOf([x, y], size), `a control held at ${x}, ${y}`).toBe(side);
  }
});

test('a window past the frame is tracked on the edge it went past, and points the way it went', () => {
  const size: [number, number] = [754, 665];
  const inset: [number, number] = [80, 20];
  const centre: [number, number] = [size[0] / 2, size[1] / 2];
  // Within the frame's own room, nothing is tracked and the pin stands where the window is.
  expect(edgeAt([377, 300], false, size, inset)).toEqual({ at: [377, 300], turned: 0, out: false, edge: 'bottom' });
  // Past the right edge: the pin is on the edge, pointing right.
  const right = edgeAt([900, centre[1]], false, size, inset);
  expect(right.out).toBe(true);
  expect(right.at[0], 'on the right edge').toBeCloseTo(size[0] - inset[0], 9);
  expect(right.edge, 'and it knows which edge that is').toBe('right');
  expect(Math.abs(right.turned), 'pointing right').toBeLessThan(1e-9);
  // Past the top: pointing up, which is a quarter turn the other way.
  const up = edgeAt([centre[0], -200], false, size, inset);
  expect(up.at[1], 'on the top edge').toBeCloseTo(inset[1], 9);
  expect(up.edge).toBe('top');
  expect(up.turned).toBeCloseTo(-Math.PI / 2, 9);
  // A window behind the pilot is one the projection mirrors, because a direction past a right angle is divided by
  // a depth that has changed sign: the direction is mirrored back here, since what the pin has to say is which way
  // to turn and the mirror says the opposite.
  expect(edgeAt([900, centre[1]], true, size, inset).at[0], 'behind and to the right').toBeCloseTo(inset[0], 9);
  expect(edgeAt([-900, centre[1]], true, size, inset).at[0], 'behind and to the left').toBeCloseTo(
    size[0] - inset[0],
    9,
  );
  // A thing behind the pilot is off the frame whatever its own mirror lands on: a point exactly behind mirrors onto the
  // middle of the frame, which is the one place it must not be left standing.
  const straightBehind = edgeAt([centre[0], centre[1]], true, size, inset);
  expect(straightBehind.out, 'behind the pilot is past the frame').toBe(true);
  expect(straightBehind.at).toEqual([centre[0], size[1] - inset[1]]);
  // And every tracked pin is inside the frame, whatever the direction it came from.
  for (const [x, y] of [
    [-4000, 0],
    [4000, 3000],
    [0, -4000],
    [-200, 900],
    [centre[0], centre[1]],
  ]) {
    const tracked = edgeAt([x, y], false, size, inset);
    expect(tracked.at[0]).toBeGreaterThanOrEqual(inset[0] - 1e-6);
    expect(tracked.at[0]).toBeLessThanOrEqual(size[0] - inset[0] + 1e-6);
    expect(tracked.at[1]).toBeGreaterThanOrEqual(inset[1] - 1e-6);
    expect(tracked.at[1]).toBeLessThanOrEqual(size[1] - inset[1] + 1e-6);
  }
});

test('controls held on one edge are laid out along it, so no two are drawn over one another', () => {
  const size: [number, number] = [754, 665];
  const held = [
    { at: [14, 300] as [number, number], edge: 'left' as const },
    { at: [14, 302] as [number, number], edge: 'left' as const },
    { at: [14, 304] as [number, number], edge: 'left' as const },
    { at: [740, 400] as [number, number], edge: 'right' as const },
  ];
  const spread = spreadOnEdge(held, size, 28, 14);
  // The order along the edge is kept, and each is clear of the one before it by the room it needs.
  expect(spread[0]).toEqual([14, 300]);
  expect(spread[1][1] - spread[0][1]).toBeGreaterThanOrEqual(28);
  expect(spread[2][1] - spread[1][1]).toBeGreaterThanOrEqual(28);
  // An edge with one control on it leaves it where it was, and the other edge is not moved by this one.
  expect(spread[3]).toEqual([740, 400]);
  for (const point of spread) {
    expect(point[0]).toBeGreaterThanOrEqual(14);
    expect(point[0]).toBeLessThanOrEqual(size[0] - 14);
    expect(point[1]).toBeGreaterThanOrEqual(14);
    expect(point[1]).toBeLessThanOrEqual(size[1] - 14);
  }
  // A run with more on it than the edge has room for is brought back whole rather than piled at the far end: the
  // spacing is what gives way and the last one stays inside the frame.
  const crowd = Array.from({ length: 40 }, (_, index) => ({
    at: [14, 300 + index] as [number, number],
    edge: 'left' as const,
  }));
  const packed = spreadOnEdge(crowd, size, 28, 14);
  expect(packed[packed.length - 1][1]).toBeLessThanOrEqual(size[1] - 14 + 1e-9);
  for (let index = 1; index < packed.length; index += 1) {
    expect(packed[index][1]).toBeGreaterThan(packed[index - 1][1]);
  }
});

test('the line back to a unit runs along the shell, a parallel and then a meridian', () => {
  const from: [number, number] = [0.3, -0.2];
  const to: [number, number] = [0.9, 0.15];
  const run = leaderPath(from, to);
  expect(run.length, 'a run of steps each way').toBe(41);
  // Read back as bearings: the first leg holds the patch's own elevation and turns to the entity's azimuth...
  const headings = run.map(bearingOf);
  for (let step = 0; step <= 20; step += 1) {
    expect(headings[step][1], 'the first leg is the parallel the patch stands on').toBeCloseTo(from[1], 9);
  }
  expect(headings[20][0], 'and it ends on the entity own meridian').toBeCloseTo(to[0], 9);
  // ...and the second holds that azimuth and climbs to the entity's elevation.
  for (let step = 21; step < headings.length; step += 1) {
    expect(headings[step][0], 'the second leg is the entity own meridian').toBeCloseTo(to[0], 9);
  }
  expect(headings[headings.length - 1][1], 'and it ends at the entity').toBeCloseTo(to[1], 9);
  // Orthogonal and unbroken: every step is a step, and no two consecutive points are the same point.
  for (let step = 0; step < run.length; step += 1) {
    expect(Number.isFinite(run[step][0]) && Number.isFinite(run[step][1]) && Number.isFinite(run[step][2])).toBe(
      true,
    );
    if (step > 0) {
      expect(bearingGap(headings[step], headings[step - 1]), 'the run is continuous').toBeLessThan(0.2);
    }
  }
});

test('a patch is sized from its own corner, and never past what it may be', () => {
  const middle: [number, number] = [400, 300];
  const cell = cellAcross(LOOK.fov, FRAME[1]);
  // A window opens at the size its camera declares, so its own corner stands half of that size from its middle: a
  // pointer exactly there is the size the patch already is, which is what makes the grip sit on the patch's corner.
  const corner: [number, number] = [middle[0] + (cell * 1) / 2, middle[1] + (cell * 0.6) / 2];
  const same = sized(middle, corner, FRAME, LOOK);
  expect(same[0]).toBeCloseTo(1, 6);
  expect(same[1]).toBeCloseTo(0.6, 6);
  // The two axes are read apart, so a drag that goes only across widens the patch and leaves its height alone.
  const wider = sized(middle, [corner[0] + 120, corner[1]], FRAME, LOOK);
  expect(wider[0]).toBeGreaterThan(same[0]);
  expect(wider[1]).toBeCloseTo(0.6, 6);
  // Pulled back to the patch's own middle, or past it, the size is its floor rather than a patch turned inside out.
  expect(sized(middle, middle, FRAME, LOOK)).toEqual(CELL_FLOOR);
  expect(sized(middle, [middle[0] - 400, middle[1] - 400], FRAME, LOOK)).toEqual(CELL_FLOOR);
  // And taken out to the far side of the frame it is its ceiling, however far the pointer goes.
  expect(sized(middle, [middle[0] + 9000, middle[1] + 9000], FRAME, LOOK)).toEqual(CELL_CEILING);
});

test('a window stands over its carrier, unless its kind stands over the place', () => {
  const carried: [number, number] = [0.4, 0.2];
  const centre: [number, number] = [0, 0];
  // A window of one member is that member's own place, which is every kind that does not say otherwise.
  expect(anchorOf(carried, centre, false)).toEqual(carried);
  // A window of the ground is every unit's, so it stands over the place rather than over one carrier.
  expect(anchorOf(carried, centre, true)).toEqual(centre);
});
