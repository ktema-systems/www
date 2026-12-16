// The frame's own structure names no project's own domain.
//
// The whole surface rests on one envelope and one structure for every domain, with the detail left to whoever observes
// it (delta-entity-type: the envelope is universal, the payload is the domain's). A unit's name is the domain's own
// instance vocabulary, the one thing no bundle shares with another, so a unit's name carried in the frame's own code
// would be a domain the frame was written for. It has been broken once, by a camera table that carried a
// demonstration's own footage, which is why this is a test rather than a habit.
//
// Two trees are read: the frame's, which is what the rule is about, and this deployment's own adapter. The frame is read
// at its installed path, so a linked checkout and a published version are the same subject.
//
// What is held is the unit names and the abilities that are compounds. An ability like `approve` is an ordinary word
// and appears in prose for its own reasons, so holding it would report the language rather than a leak.

import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';

const here = (path: string) => fileURLToPath(new URL(path, import.meta.url));

/** Every TypeScript file under a directory, which is what is read for a leaked name. */
function files(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = `${dir}/${entry.name}`;
    if (entry.isDirectory()) return files(path);
    return /\.tsx?$/.test(entry.name) ? [path] : [];
  });
}

/** The trees the rule is about: the surface and this deployment's own code. */
const TREES = [here('../node_modules/@ssccsorg/skene-frame/src'), here('../src')];

interface Unit {
  abilities?: string[];
}

const board = JSON.parse(readFileSync(here('../projects.json'), 'utf8')) as {
  projects: { resources: { kind: string; at: unknown }[] }[];
};

/**
 * The parts of the stack the frame is a surface over.
 *
 * The frame names these for its own reasons: the storage, the distributor and the executor are what it is a window
 * onto, and one command surface it speaks is the client crate's. A project of this repository's own parts is named
 * after them, so those names are not a domain the frame leaked. They are the substrate the frame is a surface of, and
 * the distinction is the whole point of holding the rest.
 */
const STACK = new Set(['ktema', 'actus', 'zedhl', 'nexus', 'chton', 'krisis', 'kletos', 'kletos-client']);

/** Each project's own vocabulary: the names it stands its units under, and the compounds it lets them be asked for. */
const domains = new Set<string>();
for (const project of board.projects) {
  const place = project.resources.find((resource) => resource.kind === 'place')?.at as
    | { units?: Record<string, Unit> }
    | undefined;
  for (const [id, unit] of Object.entries(place?.units ?? {})) {
    if (!STACK.has(id)) domains.add(id);
    for (const ability of unit.abilities ?? []) if (ability.includes('-')) domains.add(ability);
  }
}

const names = (text: string, word: string): boolean =>
  new RegExp(`\\b${word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`).test(text);

test('the projects declare the vocabulary this is held against', () => {
  expect(domains.size, 'the projects name enough to be worth holding').toBeGreaterThan(20);
  for (const word of ['spiderpi-1', 'servo-drive-3', 'delta-cockpit', 'torque-control']) {
    expect(domains.has(word), `${word} is a project's own`).toBe(true);
  }
});

test('neither the frame nor this adapter names a unit of any project', () => {
  const found: string[] = [];
  for (const tree of TREES) {
    for (const file of files(tree)) {
      const text = readFileSync(file, 'utf8');
      for (const word of domains) if (names(text, word)) found.push(`${file.split('/src').pop()}: ${word}`);
    }
  }
  expect(found, 'the frame carries one structure and no domain').toEqual([]);
});
