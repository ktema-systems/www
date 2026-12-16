// One pick, read one way.
//
// A record and the entity that wrote it are the same choice, whichever surface named it: the stream names
// a record, the rail and the plan name an entity, and the board names either. If the two halves of the
// pick could part, the rail would highlight one thing while the board rings another, which is the defect
// this holds shut.
//
// The other half of this store is the arrangement of the surface: which panels are folded out, and whether
// they are folded as the pilot left them or as one press put them. It is held here rather than in the
// components because the same arrangement is pressed from three places, and two names for it would part the
// same way the pick would.

import { beforeEach, expect, test } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { bundleOf, type ProjectDocument } from '@ssccsorg/skene-frame/lib/project';
import { declaredIn, registerPanel, type PanelUnit } from '@ssccsorg/skene-frame/lib/panels';
import { useSelection } from '@ssccsorg/skene-frame/stores/selection';
import type { Entry } from '@ssccsorg/skene-kernel';

const ROOT = fileURLToPath(new URL('../', import.meta.url));

const fact = (origin: string, at: number): Entry => ({ kind: 'fact', at, origin, bytes: 32, cycle: at });

/**
 * The frame's panels as this file knows them.
 *
 * The register is the app's and a test that imported it would be a test of the frame's own modules; what the store's
 * half of the arrangement has to do is hold answers for whatever names it is given, so the panels here are two and
 * named for this file. What each one says it starts as is different, because a panel the store has never been told
 * about is the case the map's being short exists for.
 */
const UNIT = (key: string, starts: boolean) =>
  ({ key, at: 'left', order: 0, side: 'left', label: key, title: key, starts, Icon: () => null, View: () => null }) as PanelUnit;
const PANELS = [UNIT('one', true), UNIT('two', false)];
for (const panel of PANELS) registerPanel(panel);

/** The arrangement as the frame stands in it: what the pilot has said, and each panel's own answer otherwise. */
const panels = () => {
  const said = useSelection.getState().open;
  return Object.fromEntries(PANELS.map((panel) => [panel.key, said[panel.key] ?? panel.starts]));
};

/** The arrangement the pilot has actually spoken about, which is what a fold has to remember. */
const said = () => useSelection.getState().open;

beforeEach(() => useSelection.getState().select(null));

test('a record picked anywhere carries the entity that wrote it', () => {
  const record = fact('servo-drive-3/cycle', 8);
  useSelection.getState().select(record);
  expect(useSelection.getState().selected).toBe(record);
  expect(useSelection.getState().unit).toBe('servo-drive-3');
});

test('an entity picked carries its last record, which is the same state the other way round', () => {
  const record = fact('conveyor-7/speed', 4);
  useSelection.getState().selectUnit('conveyor-7', record);
  expect(useSelection.getState().unit).toBe('conveyor-7');
  expect(useSelection.getState().selected).toBe(record);
});

test('a record no entity wrote leaves no entity picked', () => {
  // A hint belongs to the environment the work ran under rather than to an entity's record, so it picks
  // nothing but itself, exactly as the rail lists it among the writers of nothing.
  const hint: Entry = { kind: 'hint', at: 0, label: 'bounds', content: 'run=20min' };
  useSelection.getState().select(hint);
  expect(useSelection.getState().selected).toBe(hint);
  expect(useSelection.getState().unit).toBeNull();
});

test('a picked entity whose record is not named yet is still the pick', () => {
  // A unit the run has not reached has no record to show, and the space's frame says which unit that is
  // rather than going blank. It is a pick of the entity with nothing picked alongside it.
  useSelection.getState().selectUnit('hauler-9', null);
  expect(useSelection.getState().unit).toBe('hauler-9');
  expect(useSelection.getState().selected).toBeNull();
});

test('a pick of the unit already picked is a second look at it', () => {
  // The board looks at the unit the pick names when the pick arrives, and a control held on the frame's edge is
  // pressed on the unit already picked as often as on one that is not: what has to change for the press to do what
  // it says is the look and not the pick.
  const record = fact('drone-7/reading', 3);
  useSelection.getState().selectUnit('drone-7', record);
  const once = useSelection.getState().look;
  useSelection.getState().selectUnit('drone-7', record);
  expect(useSelection.getState().look, 'the same pick again is another look').toBe(once + 1);
  useSelection.getState().select(record);
  expect(useSelection.getState().look, 'and so is the same record named the other way').toBe(once + 2);
});

test('every panel of the frame folds the one way, each by its own name', () => {
  // The columns beside the board and the transport under it are one kind of thing: each is a panel whose body can be
  // put away and whose box is then not drawn. What the store holds is one answer a panel and not a field a panel, so
  // the same two presses work for any panel the register has, and a panel added later is one no edit here.
  for (const panel of PANELS) {
    const before = panels()[panel.key];
    useSelection.getState().setOpen(panel.key, !before);
    expect(panels()[panel.key], `${panel.key} folds`).toBe(!before);
    useSelection.getState().setOpen(panel.key, before);
    expect(panels()[panel.key], `${panel.key} opens again`).toBe(before);
  }
});

// The view can be given the layout at one press, and the press has to be undoable: what it undoes to is the
// arrangement the pilot had, because a control that puts the panels back somewhere else has not undone
// anything. It is tested against an arrangement that is neither the default nor all-folded, so "where they
// were" is a real question rather than the state the store opens in.
test('every panel folds at one press, and opens back to the arrangement the pilot had', () => {
  const before = said();
  useSelection.getState().arrange({ one: true, two: true });

  useSelection.getState().foldAll(panels());
  expect(panels(), 'every panel is folded at one press').toEqual({ one: false, two: false });
  expect(said(), 'and what stands is what the fold wrote, one answer a panel').toEqual({ one: false, two: false });

  useSelection.getState().restore();
  expect(panels(), 'and they come back to the arrangement the pilot had').toEqual({ one: true, two: true });
  expect(useSelection.getState().beforeAll, 'with nothing left to undo to').toBeNull();
  useSelection.setState({ open: before });
});

// Folding one panel on its own takes the arrangement back into the pilot's hands: the next press is a fold of
// what is there now rather than a return to an arrangement the pilot has already left.
test('a panel folded on its own leaves the arrangement to the pilot again', () => {
  const before = said();
  useSelection.getState().arrange({ one: true, two: true });

  useSelection.getState().foldAll(panels());
  useSelection.getState().setOpen('one', true);
  expect(useSelection.getState().beforeAll, 'the arrangement it would go back to is forgotten').toBeNull();

  useSelection.getState().foldAll(panels());
  expect(panels(), 'the next press folds what is there now').toEqual({ one: false, two: false });
  useSelection.setState({ open: before });
});

// A project declares where the frame starts for it, and the declaration is read out of the board file rather than made
// up here: a project whose work is a conversation opens on the console, and the fields the demonstration runs name
// nothing, because for them the frame stands where the pilot left it. What a project declares is only what it said: the
// frame's arrangement is the pilot's, and a panel the project is silent about is a panel it has not moved.
test('a project declares what it says about the frame, and no more', () => {
  const board = JSON.parse(readFileSync(`${ROOT}projects.json`, 'utf8')) as { projects: ProjectDocument[] };
  const declared = (id: string) =>
    bundleOf(board.projects.find((each) => each.id === id) as ProjectDocument, board.projects).layout ?? {};
  // The app's own four panels, named the way the board file names them: the register is what a bundle is read against,
  // and this file has no frame of its own to ask.
  const framed = [UNIT('rail', true), UNIT('console', false), UNIT('timeline', true), UNIT('plan', true)];

  expect(declaredIn(declared('digital'), framed), 'the conversation names the console').toEqual({ console: true });
  expect(declaredIn(declared('drive'), framed), 'a project that declares nothing declares nothing').toEqual({});
  expect(declaredIn({}, framed), 'no declaration is no declaration').toEqual({});
  expect(
    declaredIn({ elsewhere: true, rail: false }, framed),
    'a name this frame has no panel for',
  ).toEqual({ rail: false });
});

// What the store does with a resolved declaration: it applies it over the arrangement that stands, so a panel the
// project is silent about keeps the place the pilot left it in. Applying one that says what already stands changes
// nothing, which is what keeps a declaration applied from an effect from notifying its own reader.
test('a declaration is applied over the arrangement that stands, and one that changed nothing is a no-op', () => {
  const before = said();
  useSelection.getState().arrange({ one: false, two: true });
  expect(panels(), 'the declaration is applied').toEqual({ one: false, two: true });
  expect(useSelection.getState().beforeAll, 'and nothing is waiting to be undone').toBeNull();

  const held = useSelection.getState().open;
  useSelection.getState().arrange({ one: false, two: true });
  expect(useSelection.getState().open, 'the same declaration again is not a new map').toBe(held);

  useSelection.getState().arrange({});
  expect(useSelection.getState().open, 'a project that declares nothing leaves the arrangement alone').toBe(held);

  useSelection.getState().arrange({ two: false });
  expect(panels(), 'a panel the project names is moved, and the one it is silent about is not').toEqual({
    one: false,
    two: false,
  });
  useSelection.setState({ open: before });
});

// A frame with room for one panel draws the one that was brought forward, so which one that is is held here rather than
// worked out at the overlay: a press is the pilot asking to see a panel, and the second press that asked for the console
// did not ask for the rail a second time.
test('a panel opened is the one brought forward, and one put away is not', () => {
  const before = said();
  useSelection.setState({ front: null });

  useSelection.getState().setOpen('two', true);
  expect(useSelection.getState().front, 'the panel just asked for').toBe('two');
  useSelection.getState().setOpen('one', true);
  expect(useSelection.getState().front, 'and the next press brings its own instead').toBe('one');
  useSelection.getState().setOpen('two', false);
  expect(useSelection.getState().front, 'putting away a panel that was not the one up leaves it up').toBe('one');
  useSelection.getState().setOpen('one', false);
  expect(useSelection.getState().front, 'and putting the one up away leaves nothing up').toBeNull();

  useSelection.getState().setOpen('one', true);
  useSelection.getState().foldAll(panels());
  expect(useSelection.getState().front, 'a fold of every panel is a frame with nothing up').toBeNull();

  useSelection.setState({ open: before, front: null });
});

// What is kept between visits is the arrangement and not what was brought forward, so on the second visit the map
// already says what the project declares. A guard that returned on that alone applied the declaration and left the frame
// with nothing up, which is the one case the field exists for.
test('a project brings its panel forward even when the arrangement already said so', () => {
  useSelection.setState({ open: { one: true, two: true }, front: null });
  useSelection.getState().arrange({ two: true });
  expect(useSelection.getState().front, 'the panel the project named').toBe('two');
  useSelection.setState({ open: {}, front: null });
});
