// This deployment's own answer to the views the frame holds back.
//
// The frame's bar, the seat, the bands and the addresses are held in Skene with the frame itself. What only this board can
// answer is which of its projects names a view the frame has not settled: a picture that claims something about a space
// waits for the project that asks for it, and a second project naming one is a decision taken in a bundle rather than in
// this file.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';

const BOARD = fileURLToPath(new URL('../', import.meta.url));

/** The readings the frame has not settled, which a project asks for by name. */
const EXPERIMENTS = ['hex', 'outside'];

test('the views the frame has not settled stand in the one project that asks for them', () => {
  const document = JSON.parse(readFileSync(`${BOARD}projects.json`, 'utf8')) as {
    projects: { id: string; resources: { kind: string; at?: unknown }[] }[];
  };
  const askers = document.projects.filter((project) => {
    const layout = project.resources.find((resource) => resource.kind === 'layout')?.at as
      | Record<string, unknown>
      | undefined;
    return EXPERIMENTS.some((key) => layout?.[key] === true);
  });
  expect(askers.map((project) => project.id), 'exactly one project asks, and it is the yard').toEqual(['game']);
});
