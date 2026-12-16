// What a member can be asked, and the one thing a control drawn from it must be: a name the member's own reader finds.
//
// An ability is a name in the place's declaration, and a name says nothing about whether a line to it would run. So the
// console draws its controls from the member's own answer, and the reader of that answer is the room's. What is held here
// is the pair a control is drawn from and the invariant that ties the row to the runner: every name offered is a name the
// machine's own command reader finds, so a press is a line the member accepts rather than one it refuses.
//
// The sim is where both halves are visible at once, because one file is its declaration of its machines and the reader it
// runs them with. Nothing here starts a server: the pairs and the reading are the whole of what a control is drawn from.

import { expect, test } from 'vitest';

import type { Asked } from '@ssccsorg/skene-frame/lib/channel';
import { useAskStore } from '@ssccsorg/skene-frame/stores/asks';
import { askedBy, commandsFor, deviceOf, vocabularyOf } from '../tools/sim-devices';

const SPIDER = deviceOf('spider') as NonNullable<ReturnType<typeof deviceOf>>;

test('what a machine can be asked is the commands it runs, in its own words', () => {
  const asked = askedBy(SPIDER);
  expect(asked.length, 'a spider has commands of its own').toBeGreaterThan(0);
  expect(asked.map((each) => each.name)).toContain('move');
  // What the control says on rollover is the machine's own sentence and not the frame's: the frame has no idea what
  // walking on six legs is called.
  expect(asked.find((each) => each.name === 'move')?.does).toBe('walk where it was told');
});

test('every name offered is a name the machine own reader finds, so a press is a line it accepts', () => {
  // The row and the runner are one declaration read twice, and this is the invariant that ties them together: a control
  // the machine would answer "no such command" to is a control whose mark promises something the line cannot carry.
  for (const asked of askedBy(SPIDER)) {
    expect(
      commandsFor(SPIDER, asked.name).map((each) => each.tool),
      `${asked.name} is a command the machine runs`,
    ).toContain(asked.name);
  }
});

test('a project that declares its own machines is asked about those and not the sim own', () => {
  // A project's own vocabulary is read first, which is what lets a space stand machines the sim was never written for.
  const own = vocabularyOf({
    rover: {
      parts: { hub: ['motor'] },
      commands: [{ tool: 'hub-turn', label: 'turn the hub', words: ['turn'], part: 'hub' }],
    },
  });
  expect(askedBy(own.rover)).toEqual([{ name: 'hub-turn', does: 'turn the hub' }]);
});

test('a kind the sim has no machine for is a member with nothing to offer', () => {
  // The declaration says what a member is for and this says what a line to it would run, so where the sim stands in for
  // nothing there is nothing to run: the row is not drawn rather than drawn and refused.
  expect(deviceOf('machine')).toBeNull();
  expect(deviceOf('workspace')).toBeNull();
  expect(deviceOf(undefined)).toBeNull();
});

test('a member is asked once, however many times its row is drawn', () => {
  useAskStore.setState({ rows: {}, asked: {} });
  useAskStore.getState().answered('rover-1', null);
  expect(useAskStore.getState().asked['rover-1'], 'the claim is made before the answer arrives').toBe(true);
  expect(useAskStore.getState().rows['rover-1'], 'and a claim carries no answer, so it cannot be read as one').toBeUndefined();

  const found: Asked[] = [{ name: 'hub-turn', does: 'turn the hub' }];
  useAskStore.getState().answered('rover-1', found);
  expect(useAskStore.getState().rows['rover-1']).toEqual(found);
});

test('a room that answered nothing is not a room that answered with nothing to draw', () => {
  // The two are the same drawing and different facts, and the reader says which: no row at all is a room that does not
  // answer this member, and an empty row is a member it answers for and has nothing to offer. The console draws neither,
  // which is the point: what it must not do is draw a control the member would refuse.
  useAskStore.setState({ rows: {}, asked: {} });
  useAskStore.getState().answered('rover-1', []);
  expect(useAskStore.getState().rows['rover-1']).toEqual([]);
  expect(useAskStore.getState().rows['drone-2'], 'a member nobody asked is unknown rather than empty').toBeUndefined();
});

test('another room forgets what this one answered, because a member name is not a room own', () => {
  useAskStore.setState({ room: 'drive', rows: {}, asked: {} });
  useAskStore.getState().answered('rover-1', [{ name: 'hub-turn', does: 'turn the hub' }]);
  useAskStore.getState().clear('game');
  expect(useAskStore.getState().room, 'the store is a reading of the room it was told about').toBe('game');
  expect(useAskStore.getState().rows, 'two projects may stand a member under one name').toEqual({});
  expect(useAskStore.getState().asked).toEqual({});
});

test('the room is kept with the answers, so a reader can tell whether they are its own', () => {
  // The answers outlive every panel that reads them, so which room they are about cannot be a panel's memory of it: a
  // panel put away and mounted again would otherwise read the last room's answer as this one's and never ask again.
  useAskStore.getState().clear('drive');
  expect(useAskStore.getState().room).toBe('drive');
  useAskStore.getState().answered('rover-1', [{ name: 'wheel-drive', does: 'turn the hub' }]);
  expect(useAskStore.getState().room, 'an answer does not change which room is held').toBe('drive');
  useAskStore.getState().clear('game');
  expect(useAskStore.getState().rows['rover-1'], 'and the answer goes with the room it was about').toBeUndefined();
});
