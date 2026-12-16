// The state line a device reports, and the store that holds it.
//
// The line is the seam between a turn and the board: a device answer is prose, and the board needs
// a position. What is held here is that a well-formed line is read, a malformed one is dropped, and
// a reading from another project cannot move this one's units.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';

import type { Message, Progress } from '@ssccsorg/skene-frame/lib/channel';
import { statesOf } from '@ssccsorg/skene-kernel';
import { bundleOf, type ProjectDocument } from '@ssccsorg/skene-frame/lib/project';
import { buildModel, worldOf } from '@ssccsorg/skene-frame/lib/world';
import { useLive } from '@ssccsorg/skene-frame/stores/live';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const board = JSON.parse(readFileSync(`${ROOT}projects.json`, 'utf8')) as {
  projects: ProjectDocument[];
};
const document = board.projects.find((project) => project.id === 'spiderwing') as ProjectDocument;
const bundle = bundleOf(document, board.projects);
bundle.text = readFileSync(`${ROOT}${bundle.record}`, 'utf8');
const model = buildModel(bundle.text, bundle);

const message = (role: Message['role'], content: string): Message => ({
  id: `${role}-${content.length}`,
  thread_id: 'thread-1',
  role,
  content,
  at: '2026-10-21T00:00:00.000Z',
});

const progress = (messages: Message[]): Progress => ({
  agent: 'litewing',
  thread_id: 'thread-1',
  messages,
  done: false,
});

test('a state line is read as the positions it names', () => {
  expect(statesOf('state {"spiderpi":[100,130],"litewing":[420,140]}')).toEqual({
    spiderpi: [100, 130],
    litewing: [420, 140],
  });
});

test('a state line among other lines is still read', () => {
  expect(statesOf('litewing report: mapped the gate\nstate {"litewing":[220,100]}\n')).toEqual({
    litewing: [220, 100],
  });
});

test('a malformed state line is dropped rather than drawn as a place', () => {
  expect(statesOf('state {not json}')).toEqual({});
  expect(statesOf('state {"litewing":[220]}')).toEqual({});
  expect(statesOf('state {"litewing":["220",100]}')).toEqual({});
  expect(statesOf('state [1,2]')).toEqual({});
});

test('the last state line wins', () => {
  expect(statesOf('state {"litewing":[1,2]}\nstate {"litewing":[3,4]}')).toEqual({
    litewing: [3, 4],
  });
});

test('a turn moves only the units it reports, in the project that reported them', () => {
  useLive.getState().reset('spiderwing');
  useLive.getState().apply(
    'spiderwing',
    progress([message('assistant', 'state {"litewing":[220,100]}')]),
  );
  expect(useLive.getState().states).toEqual({ litewing: [220, 100] });

  useLive.getState().apply(
    'spiderwing',
    progress([message('assistant', 'state {"spiderpi":[200,110]}')]),
  );
  expect(useLive.getState().states).toEqual({ litewing: [220, 100], spiderpi: [200, 110] });

  useLive.getState().apply(
    'another-project',
    progress([message('assistant', 'state {"litewing":[0,0]}')]),
  );
  expect(useLive.getState().project).toBe('another-project');
  expect(useLive.getState().states).toEqual({ litewing: [0, 0] });
});

test('a live state stands the unit on the board and the map', () => {
  const before = worldOf(model, 5);
  const after = worldOf(model, 5, undefined, undefined, [], { spiderpi: [300, 100] });
  const stood = after.standing.find((unit) => unit.id === 'spiderpi');
  expect(stood?.ground[0]).toBeCloseTo(300, 5);
  expect(stood?.ground[1]).toBeCloseTo(100, 5);
  expect(stood?.at).not.toEqual(before.standing.find((unit) => unit.id === 'spiderpi')?.at);
});

test('a user line is not a device state, and a turn with none leaves the board alone', () => {
  useLive.getState().reset('spiderwing');
  useLive.getState().apply(
    'spiderwing',
    progress([message('user', 'state {"litewing":[1,1]}')]),
  );
  expect(useLive.getState().states).toEqual({});

  useLive.getState().apply(
    'spiderwing',
    progress([message('assistant', 'litewing report: mapped the gate')]),
  );
  expect(useLive.getState().states).toEqual({});
});
