// The claim register as a space, held to the snapshot it is generated from.
//
// The center states the claims and the pages under them; the run is what Delta draws. A page with an artifact is a fact
// on its claim's unit and a page without one is an intent nobody concluded, so the rail's open list is the work the
// center states and has not recorded. What is checked here is that the space says what the snapshot says.

import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';
import { parseScenario } from '@ssccsorg/skene-kernel';
import { bundleOf } from '@ssccsorg/skene-frame/lib/project';
import { buildModel, worldOf } from '@ssccsorg/skene-frame/lib/world';

const ROOT = fileURLToPath(new URL('../', import.meta.url));

interface Page {
  id: string;
  kind: string;
  source?: string;
}

interface Claim {
  id: string;
  evidence: Page[];
}

interface Snapshot {
  claims: Claim[];
  unplaced?: Page[];
}

const snapshot = JSON.parse(readFileSync(`${ROOT}projects/claims/claims.json`, 'utf8')) as Snapshot;
const run = parseScenario(readFileSync(`${ROOT}projects/claims/claims.txt`, 'utf8'));

const labels = (kind: string) =>
  new Set(run.records.filter((entry) => entry.kind === kind && entry.label).map((entry) => entry.label as string));

test('the committed run is the one the snapshot assembles', () => {
  expect(() => execFileSync(process.execPath, ['tools/claims.mjs', '--check'], { cwd: ROOT })).not.toThrow();
});

test('the run is one the reader models, with nothing it has to skip', () => {
  expect(run.unknown).toEqual([]);
});

test('every claim and every unplaced page is a unit the run writes on', () => {
  const units = new Set(run.records.map((entry) => entry.origin?.split('/')[0]).filter(Boolean));
  for (const claim of [...snapshot.claims, ...(snapshot.unplaced?.length ? [{ id: 'unplaced' }] : [])]) {
    expect(units, claim.id).toContain(claim.id);
  }
});

test('a page with an artifact is a fact and a page without one is an open intent', () => {
  const facts = labels('fact');
  const intents = labels('intent');
  const produced = new Set(
    run.records.filter((entry) => entry.kind === 'intent' && entry.produced && entry.label).map((entry) => entry.label as string),
  );
  for (const page of [...snapshot.claims.flatMap((claim) => claim.evidence), ...(snapshot.unplaced ?? [])]) {
    if (page.kind === 'specified') {
      expect(intents, `${page.id} is stated and not recorded`).toContain(page.id);
      expect(produced.has(page.id), `${page.id} has no artifact, so nothing concludes it`).toBe(false);
    } else {
      expect(facts, `${page.id} is recorded`).toContain(page.id);
    }
  }
});

test('the space stands one unit per claim, and every one of them has written', () => {
  const text = readFileSync(`${ROOT}projects/claims/claims.txt`, 'utf8');
  const document = JSON.parse(readFileSync(`${ROOT}projects/claims/project.json`, 'utf8'));
  const bundle = bundleOf(document, []);
  bundle.text = text;
  const world = worldOf(buildModel(text, bundle), parseScenario(text).events.length);
  const expected = [...snapshot.claims.map((claim) => claim.id), ...(snapshot.unplaced?.length ? ['unplaced'] : [])];
  expect(world.standing.map((unit) => unit.id).sort()).toEqual(expected.sort());
});

// A shot is footage the center publishes, and the window that plays it belongs to the claim it is evidence for. The
// source is the page's, so a shot that moves moves in one place and the check says the window went with it.
test('a shot the center holds is a window on the claim it belongs to', () => {
  interface View {
    id: string;
    kind: string;
    src?: string;
  }
  const document = JSON.parse(readFileSync(`${ROOT}projects/claims/project.json`, 'utf8')) as {
    resources: { kind: string; at: { units: Record<string, { views?: View[] }> } }[];
  };
  const units = document.resources.find((resource) => resource.kind === 'place')?.at.units ?? {};

  for (const claim of snapshot.claims) {
    for (const page of claim.evidence) {
      if (!page.source?.endsWith('.mp4')) continue;
      const shots = (units[claim.id]?.views ?? []).filter((view) => view.kind === 'media').map((view) => view.src);
      expect(shots, `${page.id} is a shot, so its claim carries the window`).toContain(page.source);
    }
  }

  const carried = new Set(snapshot.claims.flatMap((claim) => claim.evidence).map((page) => page.source).filter(Boolean));
  for (const [unit, place] of Object.entries(units)) {
    for (const view of place.views ?? []) {
      if (view.kind !== 'media') continue;
      expect(carried, `${unit}/${view.id} names a shot the snapshot carries`).toContain(view.src);
    }
  }
});
