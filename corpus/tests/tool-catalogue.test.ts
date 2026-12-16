// The tools a sentence is planned with, and the calls read back out of a model's answer.
//
// The catalogue is the seam a model and the deterministic reader share: a tool names one unit and one of its commands,
// and a call that is not in the catalogue is not a command of any machine. What is held here is that the published list
// says which commands move and take a destination, and that an answer's calls become the same marks a person's line does.

import { expect, test } from 'vitest';
import { catalogueOf, turnsOf } from '../tools/tool-catalogue';
import type { PlanUnit } from '../tools/coordination';

const UNITS: PlanUnit[] = [
  {
    id: 'rover-1',
    kind: 'wheel',
    commands: [
      { tool: 'move', words: ['move', 'go'] },
      { tool: 'read-battery', words: ['battery'] },
    ],
    move: 'move',
    moving: ['move'],
  },
  {
    id: 'gate-1',
    kind: 'station',
    commands: [{ tool: 'gate-open', words: ['open'] }],
  },
];

test('every command of every unit is published as one tool', () => {
  const tools = catalogueOf(UNITS);
  expect(tools.map((each) => each.name)).toEqual([
    'rover-1__move',
    'rover-1__read-battery',
    'gate-1__gate-open',
  ]);
  expect(tools[0].description).toContain('rover-1');
  expect(tools[0].input.properties).toHaveProperty('to');
  expect(tools[0].input.properties).toHaveProperty('dx');
  // A reading takes no destination, so a model is not offered one it would be ignored at.
  expect(tools[1].input.properties).toEqual({});
  expect(tools[2].input.properties).toEqual({});
});

test('a model answer becomes the marks the room runs, and an invented tool is dropped', () => {
  const answer = {
    choices: [
      {
        message: {
          tool_calls: [
            { function: { name: 'rover-1__move', arguments: '{"to":"gate-1"}' } },
            { function: { name: 'gate-1__gate-open', arguments: '{}' } },
            { function: { name: 'gate-1__jump', arguments: '{}' } },
            { function: { name: 'rover-1__read-battery', arguments: '{}' } },
          ],
        },
      },
    ],
  };
  expect(turnsOf(answer, UNITS)).toEqual([
    { agent: 'rover-1', line: ':move to=gate-1' },
    { agent: 'gate-1', line: ':gate-open' },
  ]);
});

test('a malformed answer plans nothing rather than guessing', () => {
  expect(turnsOf({}, UNITS)).toEqual([]);
  expect(turnsOf({ choices: [{ message: { tool_calls: [{ function: { name: 'nonsense' } }] } }] }, UNITS)).toEqual([]);
  expect(
    turnsOf({ choices: [{ message: { tool_calls: [{ function: { name: 'rover-1__move', arguments: '{' } }] } }] }, UNITS),
  ).toEqual([{ agent: 'rover-1', line: ':move' }]);
});
