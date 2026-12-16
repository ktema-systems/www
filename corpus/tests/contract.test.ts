// The project declaration as a contract, held to what the frame can refuse before it reads a board.
//
// A project is a record, a place, and the vocabulary a room needs to run it, and a declaration that says any of those
// wrong is a space the frame would draw as nothing. The proof is a list of places rather than one message because what
// writes a declaration now is a person or a model, and both need to know which field to change.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';

import { slugOf, validateProject, validateSubmission } from '@ssccsorg/skene-frame/lib/contract';
import type { ProjectDocument } from '@ssccsorg/skene-frame/lib/project';

const here = (path: string) => fileURLToPath(new URL(path, import.meta.url));
const BOARD = JSON.parse(readFileSync(here('../projects.json'), 'utf8')) as { projects: ProjectDocument[] };
const VILLA = BOARD.projects.find((project) => project.id === 'villa') as ProjectDocument;

const proof = (resources: { kind: string; at: unknown }[], id = 'trial') =>
  validateProject({ format: 'project/1', id, resources }, []);

test('the board the frame ships is every project the contract reads', () => {
  const taken: string[] = [];
  for (const project of BOARD.projects) {
    const answer = validateProject(project, taken);
    expect(answer.ok, `${project.id}: ${answer.ok ? '' : answer.issues.map((issue) => issue.path).join(', ')}`).toBe(
      true,
    );
    taken.push(project.id);
  }
});

test('a name is keyed by its lower-case form, so a project a person names is a project the frame can hold', () => {
  expect(slugOf('Villa La Vigie')).toBe('villa-la-vigie');
  expect(slugOf('  --Braas ECU Bench--  ')).toBe('braas-ecu-bench');
  expect(slugOf('villa')).toBe('villa');
});

test('a declaration without a record is refused, because there is nothing to run', () => {
  const answer = proof([{ kind: 'place', at: VILLA.resources.find((resource) => resource.kind === 'place')?.at }]);
  expect(answer.ok).toBe(false);
  if (!answer.ok) expect(answer.issues.map((issue) => issue.path)).toContain('resources');
});

test('an unknown resource is refused rather than read as less than it is', () => {
  const answer = proof([
    { kind: 'record', at: 'projects/drive/drive.txt' },
    { kind: 'telemetry', at: {} },
  ]);
  expect(answer.ok).toBe(false);
});

test('two grounds are refused, because the board has one place to draw', () => {
  const place = VILLA.resources.find((resource) => resource.kind === 'place')?.at;
  const answer = proof([
    { kind: 'record', at: 'projects/drive/drive.txt' },
    { kind: 'place', at: place },
    { kind: 'place', at: place },
  ]);
  expect(answer.ok).toBe(false);
});

test('a ground box with no inside is refused', () => {
  const answer = proof([
    { kind: 'record', at: 'projects/drive/drive.txt' },
    { kind: 'place', at: { view: [0, 0, 520, 176], geo: { bounds: [7.4, 43.7, 7.4, 43.8] } } },
  ]);
  expect(answer.ok).toBe(false);
  if (!answer.ok) expect(answer.issues.map((issue) => issue.path)).toContain('place.geo.bounds');
});

test('a unit altitude is a height in metres, so a negative one is refused where the place is read', () => {
  const place = JSON.parse(
    JSON.stringify(VILLA.resources.find((resource) => resource.kind === 'place')?.at),
  ) as { units: Record<string, unknown> };
  place.units['satellite-1'] = { icon: 'satellite', geo: [7.4, 43.7], alt: -10, at: {} };
  const answer = proof([
    { kind: 'record', at: 'projects/drive/drive.txt' },
    { kind: 'place', at: place },
  ]);
  expect(answer.ok).toBe(false);
  if (!answer.ok) expect(answer.issues.map((issue) => issue.path)).toContain('place.units.satellite-1.alt');
});

test('a source is refused when it cannot answer, and a member is refused when it names none', () => {
  const answer = proof([
    { kind: 'record', at: 'projects/drive/drive.txt' },
    { kind: 'sources', at: [{ kind: 'mock' }, { member: 'folder-1', kind: 'folder' }] },
  ]);
  expect(answer.ok).toBe(false);
  if (!answer.ok) {
    expect(answer.issues.map((issue) => issue.path)).toEqual(
      expect.arrayContaining(['sources[0].member', 'sources[0].tree', 'sources[1].at']),
    );
  }
});

test('an atom the frame does not know is refused where the machine vocabulary is read', () => {
  const answer = proof([
    { kind: 'record', at: 'projects/drive/drive.txt' },
    { kind: 'kinds', at: { drone: ['reads', 'flies'] } },
  ]);
  expect(answer.ok).toBe(false);
  if (!answer.ok) expect(answer.issues.map((issue) => issue.path)).toContain('kinds.drone');
});

test('a submission carries its run beside its resources, and a document needs a record resource', () => {
  const resources = VILLA.resources.filter((resource) => !['record', 'place'].includes(resource.kind));
  const submission = validateSubmission({ format: 'project/1', id: 'villa-copy', record: 'a run', resources }, []);
  expect(submission.ok).toBe(true);
  if (submission.ok) {
    expect(submission.submission.record, 'the run is the text beside the resources').toBe('a run');
    expect(submission.submission.resources.some((resource) => resource.kind === 'record')).toBe(false);
  }
  expect(validateSubmission({ format: 'project/1', id: 'villa-copy', resources }, []).ok).toBe(false);
});
