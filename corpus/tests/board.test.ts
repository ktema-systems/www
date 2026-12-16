// The board is assembled from the project folders, so what is committed has to be what the folders say.
//
// The folders are the source and `projects.json` is the artifact. A path edited in the artifact and not in a folder
// survives until a page renders nothing, which is why the artifact is checked rather than trusted.

import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';

const ROOT = fileURLToPath(new URL('../', import.meta.url));

test('the committed board is the one the folders assemble', () => {
  // The generator is the one implementation of the assembly, so the check asks it rather than restating it here.
  expect(() => execFileSync(process.execPath, ['tools/board.mjs', '--check'], { cwd: ROOT })).not.toThrow();
});

test('every set is the one its own spec assembles', () => {
  // A set is a board over the same folders, and a set edited by hand is the same drift the complete board is checked for.
  const sets = readdirSync(`${ROOT}projects`)
    .filter((name) => name.endsWith('.board.json') && name !== 'board.json')
    .map((name) => name.slice(0, -'.board.json'.length));
  for (const set of sets) {
    expect(() =>
      execFileSync(process.execPath, ['tools/board.mjs', '--check', '--set', set], { cwd: ROOT }),
    ).not.toThrow();
  }
});

test('every run a project names is one file only that project reads', () => {
  const board = JSON.parse(readFileSync(`${ROOT}projects.json`, 'utf8')) as {
    projects: { id: string; resources: { kind: string; at: unknown }[] }[];
  };

  const named = new Map<string, string>();
  for (const project of board.projects) {
    const runs: string[] = [];
    for (const resource of project.resources) {
      if (resource.kind === 'record' && typeof resource.at === 'string') runs.push(resource.at);
      if (resource.kind === 'campaigns' && Array.isArray(resource.at)) {
        for (const campaign of resource.at as { id?: string; record?: unknown }[]) {
          if (typeof campaign.record === 'string') runs.push(campaign.record);
        }
      }
    }

    // A project with no run is a space with nothing to read, which the panel would draw as an empty one.
    expect(runs.length, `${project.id} names a run`).toBeGreaterThan(0);
    for (const run of runs) {
      expect(existsSync(`${ROOT}${run}`), `${project.id} names ${run}`).toBe(true);
      // Two projects over one file would make an edit to it a change to two records at once. One project naming it
      // twice is a campaign read over the project's own run, which is what the kwaitsing campaign does.
      const owner = named.get(run);
      expect(owner === undefined || owner === project.id, `${run} is read by one project`).toBe(true);
      named.set(run, project.id);
    }
  }
});
