// The space's intents, held to the record they are read from.
//
// An intent is not a conversation with a model: it is a piece of work the record declares, so what is
// asserted here is that each of its three records is found rather than assumed, that its state follows what
// has arrived through the three things a queue does, and that a space that declares nothing has an empty
// queue rather than one empty intent.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';

import { boundsOf, intentsOf } from '@ssccsorg/skene-kernel';
import { parseScenario } from '@ssccsorg/skene-kernel';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const text = (path: string) => readFileSync(`${ROOT}${path}`, 'utf8');

test('a declared intent carries its ask, its taker and its outcome', () => {
  // The stream delivers every event, and a claim is an event a declaration takes rather than a record,
  // so the queue is read from the events and not from the volume.
  const { events, records } = parseScenario(text('projects/drive/drive.txt'));
  // The queue reads in attention order, so the drive's three pieces of work come back as the one nobody
  // has taken, the one a robot has, and the one that is done.
  const intents = intentsOf(events);
  expect(intents.map((intent) => intent.state)).toEqual(['open', 'claimed', 'closed']);

  const closed = intents[2];
  expect(closed.description).toBe('schedule-before-next-shift');
  expect(closed.declaredBy).toBe('servo-drive-3');
  expect(closed.worker).toBe('maintenance-robot-1');
  expect(closed.from).toBe('window-now');
  expect(closed.produced).toBe('bearing-replaced');
  // The intent is the declaration itself, so picking one picks a record and not a shape.
  expect(closed.entry).toBe(records.find((record) => record.kind === 'intent'));

  // The two beside it: the open one is the space's competition, and the claimed one is not finished
  // merely because somebody took it.
  const [open, claimed] = intents;
  expect(open.worker, 'the open one has nobody').toBeNull();
  expect(open.produced).toBeNull();
  expect(claimed.worker).toBe('maintenance-robot-2');
  expect(claimed.produced, 'a claim does not conclude the work').toBeNull();
});

test('an intent runs open, then claimed, then closed, as the records arrive', () => {
  const { events } = parseScenario(text('projects/drive/drive.txt'));
  const declared = events.findIndex((event) => event.kind === 'intent');
  const claimed = events.findIndex((event) => event.kind === 'claim');
  // Up to and including the declaration: declared, and nobody has taken it yet.
  const open = intentsOf(events.slice(0, declared + 1));
  expect(open.length).toBe(1);
  expect(open[0].state, 'declared and unclaimed is open').toBe('open');
  expect(open[0].worker).toBeNull();
  // Up to and including the claim: claimed, and the work is not closed until its fact arrives.
  const claimedQueue = intentsOf(events.slice(0, claimed + 1));
  expect(claimedQueue[0].state).toBe('claimed');
  expect(claimedQueue[0].worker).toBe('maintenance-robot-1');
  expect(claimedQueue[0].produced, 'an intent is not closed by its claim').toBeNull();
  expect(intentsOf([]).length, 'a run that has declared nothing has an empty queue').toBe(0);
});

test('a space that only observes declares nothing to queue', () => {
  // The ECU writes readings and stops, which is the contrast the queue is here to say.
  expect(intentsOf(parseScenario(text('projects/ecu/ecu.txt')).events)).toEqual([]);
});

test('the bounds a run declares stand over the whole queue rather than on a row of it', () => {
  const { events } = parseScenario(text('projects/drive/drive.txt'));
  // A hint is the layer's own record and not a participant's, and the format links it to no declaration, so what the
  // run holds is one set of bounds for the queue. Reading them once is what keeps the queue and the strip under the
  // transport from stating two different sets.
  expect(boundsOf(events).map((bound) => bound.label)).toEqual(['bearing-bounds']);
  expect(intentsOf(events).length, 'and the queue they stand over is not empty').toBeGreaterThan(0);
  expect(boundsOf([]), 'a run that declares none has no bounds').toEqual([]);
});
