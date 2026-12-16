// The place's guard, held without a room.
//
// A command is judged before it moves anything, and the two outcomes have to be distinguishable by the caller that
// writes the record: an allowed command is a movement, a refused one is a reading under the unit that says which rule
// refused it. So the decision is a value here and not a boolean, and the tests keep both halves.
//
// The second half is the declaration. A guard the rehearsal's own story cannot pass would refuse the demonstration it
// exists for, so the projects that declare one are checked against the commands and the ground they declare.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';

import { judge, policyBook } from '../tools/policy';

const ROOT = fileURLToPath(new URL('../', import.meta.url));

interface Command {
  tool: string;
  moves?: [number, number];
}

interface Project {
  id: string;
  resources: { kind: string; at: unknown }[];
}

const board = JSON.parse(readFileSync(`${ROOT}projects.json`, 'utf8')) as { projects: Project[] };

test('a kind the place rules nothing about is not guarded', () => {
  expect(judge(undefined, [0, 0], [500, 500])).toEqual({ allowed: true });
  expect(policyBook(undefined)).toEqual({});
  expect(policyBook({ sprite: {} })).toEqual({ sprite: {} });
});

test('a step inside the limit is allowed, and a step exactly at it is too', () => {
  expect(judge({ maxStep: 10 }, [0, 0], [6, 8])).toEqual({ allowed: true });
  // A limit is a limit: the two sides are floats, so the comparison has a hair of room rather than an off-by-one.
  expect(judge({ maxStep: 10 }, [0, 0], [10, 0])).toEqual({ allowed: true });
});

test('a step past the limit is refused by the step rule, and the reading is the comparison', () => {
  expect(judge({ maxStep: 10 }, [0, 0], [30, 40])).toEqual({
    allowed: false,
    rule: 'step',
    detail: '50 > 10',
  });
});

test('a destination off the ground is refused at the point it asked for', () => {
  expect(judge({ bounds: [0, 0, 100, 50] }, [40, 20], [140, 20])).toEqual({
    allowed: false,
    rule: 'bounds',
    detail: '140,20 outside 0,0..100,50',
  });
  expect(judge({ bounds: [0, 0, 100, 50] }, [40, 20], [100, 50])).toEqual({ allowed: true });
});

test('a rule that cannot be a rule is refused where the policy is read', () => {
  expect(() => policyBook({ spider: { maxStep: 'far' } })).toThrow(/maxStep/);
  expect(() => policyBook({ spider: { bounds: [1, 2, 3] } })).toThrow(/four numbers/);
  expect(() => policyBook({ spider: { bounds: [100, 0, 0, 50] } })).toThrow(/inside out/);
  expect(() => policyBook([])).toThrow(/object/);
});

test('the rehearsal declares a guard its own story passes', () => {
  // The project whose room is the sim. A guard that refused one of its own commands would refuse the demonstration,
  // so it is held here. A project that reads the stack declares no guard: its room is the deployment, and a guard
  // declared there would be one nothing reads yet.
  for (const id of ['spiderwing', 'kwaitsing']) {
    const document = board.projects.find((each) => each.id === id);
    expect(document, `${id} is on the board`).toBeDefined();
    const declared = document as Project;

    const policy = policyBook(declared.resources.find((each) => each.kind === 'policy')?.at);
    const sims = declared.resources.find((each) => each.kind === 'sims')?.at as Record<string, { commands: Command[] }>;
    const place = declared.resources.find((each) => each.kind === 'place')?.at as {
      units?: Record<string, { icon?: string; at?: Record<string, [number, number]> }>;
    };

    // A guard is declared per kind of device, and every kind the project stands in for is one a guard can be about.
    expect(Object.keys(policy).sort(), `${id} guards the kinds it stands in for`).toEqual(
      Object.keys(sims).sort(),
    );

    for (const [kind, device] of Object.entries(sims)) {
      const step = policy[kind]?.maxStep;
      if (step === undefined) continue;
      for (const command of device.commands) {
        if (!command.moves) continue;
        const [dx, dy] = command.moves;
        expect(
          Math.hypot(dx, dy),
          `${id}: ${kind} ${command.tool} is inside its step limit`,
        ).toBeLessThanOrEqual(step);
      }
    }

    for (const [unit, spec] of Object.entries(place.units ?? {})) {
      const at = Object.values(spec.at ?? {}).at(-1);
      const rule = spec.icon ? policy[spec.icon] : undefined;
      if (!at || !rule) continue;
      expect(judge(rule, at, at).allowed, `${id}: ${unit} stands on its own ground`).toBe(true);
    }
  }
});
