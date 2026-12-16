// What the dashboard reads out of the scenario the engine runs.
//
// The subject is the seam, not the drawing: the reader and the engine have to agree about the same
// file, and the chain the pitch rests on has to be in the record rather than in this reader. A
// scenario the reader misreads is caught by the engine's own `count` steps.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';

import { actors, chainFor, entityOf, INTENT, parseScenario, titleOf } from '@ssccsorg/skene-kernel';
import type { ProjectDocument } from '@ssccsorg/skene-frame/lib/project';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const board = JSON.parse(readFileSync(`${ROOT}projects.json`, 'utf8')) as { projects: ProjectDocument[] };

/** Every run the board names: the project's own, and the one a campaign carries. */
const scenarios = board.projects.flatMap((project) => {
  const runs: { name: string; text: string }[] = [];
  for (const resource of project.resources) {
    if (resource.kind === 'record' && typeof resource.at === 'string') {
      runs.push({ name: project.id, text: readFileSync(`${ROOT}${resource.at}`, 'utf8') });
    }
    if (resource.kind === 'campaigns' && Array.isArray(resource.at)) {
      for (const campaign of resource.at as { id?: string; record?: unknown }[]) {
        if (typeof campaign.record === 'string') {
          runs.push({
            name: `${project.id}/${campaign.id ?? 'campaign'}`,
            text: readFileSync(`${ROOT}${campaign.record}`, 'utf8'),
          });
        }
      }
    }
  }
  return runs;
});
const drive = scenarios.find((scenario) => scenario.name === 'drive')?.text ?? '';

test('the reader derives the counts every scenario pins', () => {
  for (const { name, text } of scenarios) {
    const { checks } = parseScenario(text);
    expect(checks.length, `${name} pins its counts`).toBeGreaterThanOrEqual(2);
    for (const check of checks) {
      expect(
        check.derived,
        `${name} at ${check.at}s: the file says ${check.expected}, the reader derived ${check.derived}`,
      ).toBe(check.expected);
    }
  }
});

test('every verb in every scenario is one the reader models', () => {
  // A step added to a scenario and not to the reader would otherwise be dropped in silence, which is
  // a screen showing less than the record holds.
  for (const { name, text } of scenarios) expect(parseScenario(text).unknown, name).toEqual([]);
});

test('the ask, the taker and the outcome are one chain in the record', () => {
  const { records } = parseScenario(drive);
  const [chain, ...rest] = chainFor(records);
  // The cell declares the repair and two more pieces of work over the same record, so the chain the
  // trace lights is the first of three, and the other two are the queue it has and has not done.
  expect(rest.length, 'the scenario declares a queue rather than one line').toBe(2);

  // The declaration starts from a fact written before it and reaches the fact written after it.
  // Neither end is assembled by the reader.
  expect(chain.from?.label).toBe('window-now');
  expect(records.indexOf(chain.from as never)).toBeLessThan(records.indexOf(chain.produced as never));
  expect(chain.worker).toBe('maintenance-robot-1');
  expect(chain.produced?.content).toBe('bearing-replaced');

  // And the queue beside it: one piece of work a robot has taken and not finished, and one nobody has.
  expect(rest.every((each) => each.produced === null), 'the rest are not concluded').toBe(true);
  expect(rest[0].worker, 'the second is a robot\u2019s').toBe('maintenance-robot-2');
  expect(rest[1].worker, 'the third is nobody\u2019s').toBeNull();
});

test('the actors are the ones the file names', () => {
  const { records } = parseScenario(drive);
  const named = actors(records);
  const ids = named.map((actor) => actor.id);
  expect(ids).toContain('servo-drive-3');
  expect(ids).toContain('conveyor-7');
  expect(ids).toContain('maintenance-robot-1');
  expect(named.find((actor) => actor.id === 'maintenance-robot-1')?.role).toBe('acts');
});

test('an origin names the entity that wrote it', () => {
  expect(entityOf('servo-drive-3/cycle')).toBe('servo-drive-3');
  expect(entityOf('')).toBe('');
});

test('the clock is the report of the run, not a count of steps', () => {
  // The engine places a run of readings `interval` apart and leaves the clock on the last of them. The
  // drives write one after another, so the third drive's own run starts where the two before it left
  // the clock, and its twenty four readings eight seconds apart span 184 s. The file ends where its own
  // arithmetic ends, which is the clock the run reports for it.
  const { records } = parseScenario(drive);
  const cycles = records.filter((record) => record.origin === 'servo-drive-3/cycle' && !record.label);
  expect(cycles[0].at, 'the third drive writes where the two before it left the clock').toBe(368);
  expect(cycles[23].at, 'twenty four readings eight seconds apart span 184 s').toBe(552);
  expect(records[records.length - 1].at, 'and the run ends where the file says').toBe(11324640);
});

test('an intent the file never claims has no worker', () => {
  const { records } = parseScenario('intent answer reading reply\n');
  const [chain] = chainFor(records);
  expect(chain.worker).toBeNull();
  expect(chain.from, 'a name with no fact behind it resolves to nothing').toBeNull();
  expect(records.filter((record) => record.kind === INTENT).length).toBe(1);
});

test('a record carries the title its author gave it, and none is invented', () => {
  expect(titleOf('# the drive that felt itself fail\nseed 1\n')).toBe('the drive that felt itself fail');
  expect(titleOf('\n\nseed 1\n'), 'a file with no title has no name of its own').toBe('');
});

test('a mission writes a position and a path in the place own coordinates', () => {
  const parsed = parseScenario('time 10\nposition drone-1 5,6\npath drone-1 0,0 10,10 3 5\ncount -\n');
  expect(parsed.unknown).toEqual([]);
  const positions = parsed.records.filter((record) => record.origin === 'drone-1/position');
  expect(positions.map((record) => [record.at, record.content])).toEqual([
    [10, '5,6'],
    [10, '0,0'],
    [15, '5,5'],
    [20, '10,10'],
  ]);
  expect(() => parseScenario('position drone-1 5\n')).toThrow(/pair of coordinates/);
});
