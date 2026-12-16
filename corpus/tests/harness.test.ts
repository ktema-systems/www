// What a round should be, held without a room.
//
// The harness's claim is two claims: the flow a line sets off, read out of the declaration, and the records that arrived
// being that flow with its lifecycle intact. Both are pure, so both are held here; the harness itself only speaks to a room
// and prints. A defect in the walk or in the holding would otherwise be a harness that agreed with itself.

import { expect, test } from 'vitest';
import { flowOf, heldTo, recordsOf, type Hop, type Wire } from '../tools/round-flow';
import { MOVE_STEPS } from '../tools/sim-devices';

/** A round as a well-formed wire would carry it: declare, claim, write, one turn after another. */
function played(flow: Hop[]): Wire[] {
  const out: Wire[] = [];
  for (const hop of flow) {
    out.push({ seq: out.length, kind: 'intent', origin: hop.member, description: hop.line });
    out.push({ seq: out.length, kind: 'claim', origin: hop.member, worker: hop.member });
    for (const command of hop.commands) {
      out.push({ seq: out.length, kind: 'fact', origin: `${hop.member}/${command.part}` });
      // A move is the reading plus the path it crossed, in that order.
      if (command.moves) {
        for (let step = 0; step < MOVE_STEPS; step += 1) {
          out.push({ seq: out.length, kind: 'fact', origin: `${hop.member}/position` });
        }
      }
    }
  }
  return out;
}

const yard = flowOf('game', 'rover-1', ':wheel-drive');

test('a line reaches the machines the yard declares, in the order their own links reach them', () => {
  expect(yard.map((hop) => hop.member)).toEqual(['rover-1', 'gate-1', 'board-1', 'camera-1']);
  expect(yard.map((hop) => hop.commands.map((each) => each.tool))).toEqual([
    ['wheel-drive'],
    ['tag-read'],
    ['score-write'],
    ['frame-capture'],
  ]);
  // What each of them was told is the line the machine before it said, which is what makes the round one thing.
  expect(yard.map((hop) => hop.line)).toEqual([
    ':wheel-drive',
    'read the tag the rover left at the barrier',
    'write the score the gate called',
    'take a frame of the board the round is kept on',
  ]);
});

test('a round is a declaration, a claim and a reading a turn, which is what the wait is sized by', () => {
  // The rover's drive writes the reading and the path it crossed; the other three hops write one reading each.
  expect(recordsOf(yard)).toBe(18);
});

test('a hop that moves writes its reading and the ground it reached, in that order', () => {
  expect(yard[0].commands).toEqual([{ tool: 'wheel-drive', part: 'wheel', moves: true }]);
  const wires = played(yard);
  const wrote = wires.filter((each) => each.kind === 'fact' && each.origin?.startsWith('rover-1/'));
  expect(wrote.map((each) => each.origin)).toEqual([
    'rover-1/wheel',
    ...Array.from({ length: MOVE_STEPS }, () => 'rover-1/position'),
  ]);
  // A walk the record cannot follow is a round the space cannot draw, so a missing position is named.
  const short = wires.filter((each) => each.origin !== 'rover-1/position');
  expect(heldTo(yard, short)).not.toBeNull();
});

test('a round played whole is the round the declaration says', () => {
  expect(heldTo(yard, played(yard))).toBeNull();
});

test('a round that stops short is named by the machine it never reached', () => {
  const short = played(yard).slice(0, 10);
  expect(heldTo(yard, short)).not.toBeNull();
});

test('a reading written before the turn is claimed is refused, because the lifecycle is the claim', () => {
  // The reader accepts a conclusion whose declaration arrived and does not ask whether the turn was claimed, so this is the
  // one place a room that skipped a step would be caught.
  const wires = played(yard);
  const claim = wires.findIndex((each) => each.kind === 'claim');
  const [taken] = wires.splice(claim, 1);
  wires.splice(wires.findIndex((each) => each.kind === 'fact') + 1, 0, taken as Wire);
  expect(heldTo(yard, wires)).not.toBeNull();
});

test('a turn claimed twice is refused', () => {
  const wires = played(yard);
  const claim = wires.find((each) => each.kind === 'claim') as Wire;
  wires.splice(wires.indexOf(claim) + 1, 0, { ...claim, seq: 99 });
  expect(heldTo(yard, wires)).not.toBeNull();
});

test('a reading under a part the command does not act on is refused', () => {
  const wires = played(yard).map((each) =>
    each.origin === 'rover-1/wheel' ? { ...each, origin: 'rover-1/tyre' } : each,
  );
  expect(heldTo(yard, wires)).not.toBeNull();
});

test('a turn that declared something other than what it was told is refused', () => {
  const wires = played(yard).map((each) =>
    each.kind === 'intent' && each.origin === 'gate-1' ? { ...each, description: 'something else' } : each,
  );
  expect(heldTo(yard, wires)).not.toBeNull();
});
