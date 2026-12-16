// A human line, read as the tool calls it asks for.
//
// The reader is not a model: a unit is named by its id or its kind, a command by its own name or words, and a
// destination by another unit's name, so the plan is reproducible and a line that names no machine plans nothing. These
// tests hold that reading to a game-like vocabulary, which is the shape the sim's room hands it.

import { expect, test } from 'vitest';
import { planFor, type PlanUnit } from '../tools/coordination';

const UNITS: PlanUnit[] = [
  {
    id: 'rover-1',
    kind: 'wheel',
    commands: [
      { tool: 'move', words: ['move', 'go', 'forward', 'head', 'send', 'travel', 'toward'] },
      { tool: 'wheel-drive', words: ['drive', 'turn', 'roll', 'run'] },
      { tool: 'lane-run', words: ['lane', 'service', 'patrol', 'far'] },
      { tool: 'wheel-stop', words: ['stop', 'halt', 'brake', 'hold'] },
      { tool: 'battery-read', words: ['battery', 'charge', 'level'] },
    ],
    move: 'move',
    moving: ['move', 'wheel-drive', 'lane-run'],
  },
  {
    id: 'hexapod-1',
    kind: 'spider',
    commands: [
      { tool: 'move', words: ['move', 'go', 'forward', 'head', 'send', 'travel', 'toward'] },
      { tool: 'joint-move', words: ['joint', 'step', 'reach', 'plant'] },
      { tool: 'gait-run', words: ['gait', 'walk', 'cross'] },
      { tool: 'array-walk', words: ['array', 'patrol', 'far'] },
      { tool: 'sonar-read', words: ['sonar', 'range', 'distance'] },
    ],
    move: 'move',
    moving: ['move', 'gait-run', 'array-walk'],
  },
  {
    id: 'drone-2',
    kind: 'drone',
    commands: [
      { tool: 'move', words: ['move', 'fly', 'go', 'drive', 'head', 'send', 'travel', 'toward'] },
      { tool: 'hold', words: ['hold', 'hover', 'stay', 'station'] },
      { tool: 'map', words: ['map', 'scan', 'survey'] },
      { tool: 'read-battery', words: ['battery', 'charge', 'level'] },
    ],
    move: 'move',
    moving: ['move'],
  },
  {
    id: 'gate-1',
    kind: 'station',
    commands: [
      { tool: 'gate-open', words: ['open', 'gate', 'raise'] },
      { tool: 'tag-read', words: ['tag', 'read', 'scan'] },
    ],
  },
  {
    id: 'board-1',
    kind: 'console',
    commands: [
      { tool: 'score-write', words: ['score', 'write', 'count'] },
      { tool: 'clock-read', words: ['clock', 'time', 'minute'] },
    ],
  },
  {
    id: 'camera-1',
    kind: 'camera',
    commands: [
      { tool: 'frame-capture', words: ['frame', 'picture', 'capture', 'shoot'] },
      { tool: 'face-detect', words: ['face', 'person', 'greet'] },
    ],
  },
];

test('a coordination line becomes one turn for each device it names', () => {
  expect(
    planFor(
      'drive the rover up the service lane, walk the hexapod along the array, and map the array with the drone',
      UNITS,
    ),
  ).toEqual([
    { agent: 'rover-1', line: ':lane-run' },
    { agent: 'hexapod-1', line: ':array-walk' },
    { agent: 'drone-2', line: ':map' },
  ]);
});

test('a device that is only a destination is not given a turn', () => {
  // The gate is in the sentence as where the rover is going. It did not ask the gate to do anything, so it is not told.
  expect(planFor('drive the rover to the gate', UNITS)).toEqual([
    { agent: 'rover-1', line: ':wheel-drive to=gate-1' },
  ]);
});

test('a named device with no verb, and a line with no device, plan nothing', () => {
  expect(planFor('the rover is ready', UNITS)).toEqual([]);
  expect(planFor('the array looks quiet', UNITS)).toEqual([]);
});

test('a device gets one turn, and the specific command wins over the general one', () => {
  expect(planFor('drive the rover up the service lane', UNITS)).toEqual([{ agent: 'rover-1', line: ':lane-run' }]);
  expect(planFor('open the gate and read the tag', UNITS)).toEqual([{ agent: 'gate-1', line: ':gate-open' }]);
});

test('other devices read their own verbs, and an unknown device is never planned', () => {
  expect(planFor('write the score on the board and take a frame with the camera', UNITS)).toEqual([
    { agent: 'board-1', line: ':score-write' },
    { agent: 'camera-1', line: ':frame-capture' },
  ]);
  expect(planFor('ask the pump to start', UNITS)).toEqual([]);
});

test('a movement names its destination, or the step it takes', () => {
  expect(planFor('move the drone', UNITS)).toEqual([{ agent: 'drone-2', line: ':move' }]);
  expect(planFor('move the hexapod to the board', UNITS)).toEqual([
    { agent: 'hexapod-1', line: ':move to=board-1' },
  ]);
  expect(planFor('fly the drone north', UNITS)).toEqual([{ agent: 'drone-2', line: ':move dx=0 dy=-40' }]);
  // A destination that is not a unit in the space is not invented: the machine takes its own step.
  expect(planFor('send the rover to the panel', UNITS)).toEqual([{ agent: 'rover-1', line: ':move' }]);
});

test('a movement with no machine named moves every machine that can move', () => {
  // This is what a pilot means when they tell the space itself to move. A machine with no movement is left where it is.
  expect(planFor('move', UNITS)).toEqual([
    { agent: 'rover-1', line: ':move' },
    { agent: 'hexapod-1', line: ':move' },
    { agent: 'drone-2', line: ':move' },
  ]);
});

test('a destination given work keeps its turn, and a destination alone does not', () => {
  expect(planFor('go to the gate and open it', UNITS)).toEqual([{ agent: 'gate-1', line: ':gate-open' }]);
});

test('one sentence sends two machines to two places', () => {
  // Each unit reads the destination that follows its own mention, which is what makes a coordination line a plan rather
  // than one order said twice.
  expect(planFor('move the rover to the gate and move the hexapod to the board', UNITS)).toEqual([
    { agent: 'rover-1', line: ':move to=gate-1' },
    { agent: 'hexapod-1', line: ':move to=board-1' },
  ]);
});

test('a surface and an underwater machine read their own verbs as movement', () => {
  const sea: PlanUnit[] = [
    {
      id: 'usv-1',
      kind: 'boat',
      commands: [
        { tool: 'sail', words: ['sail', 'cross'] },
        { tool: 'evacuate', words: ['evacuate'] },
      ],
      move: 'sail',
      moving: ['sail'],
    },
    {
      id: 'auv-1',
      kind: 'auv',
      commands: [{ tool: 'dive', words: ['dive', 'descend'] }],
      move: 'dive',
      moving: ['dive'],
    },
    { id: 'harbour-1', kind: 'station', commands: [{ tool: 'link', words: ['link'] }] },
  ];
  expect(planFor('sail the boat to the harbour', sea)).toEqual([{ agent: 'usv-1', line: ':sail to=harbour-1' }]);
  expect(planFor('dive the auv north', sea)).toEqual([{ agent: 'auv-1', line: ':dive dx=0 dy=-40' }]);
});

test('a line written with mentions reads the same as one written with names', () => {
  // The `@` is how a person names a member and the name is what the reader matches: a mention is syntax, not part of
  // the name, so the line the field sends and the line a pilot types are the same order.
  expect(planFor('@rover-1 @move to @hexapod-1', UNITS)).toEqual([
    { agent: 'rover-1', line: ':move to=hexapod-1' },
  ]);
  expect(planFor('@hexapod-1 @move to @board-1', UNITS)).toEqual([
    { agent: 'hexapod-1', line: ':move to=board-1' },
  ]);
});
