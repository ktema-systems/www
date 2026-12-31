/**
 * The snapshot carries the intent inventory the hub documents declare. A planned document under
 * `hub/src/further` is an intent: adding or editing one without refreshing the snapshot leaves Space
 * with a plan it cannot name, so the invariant is pinned in the test suite as well as in
 * `npm run corpus:check`.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { collect } from '../../tools/intents.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const snapshot = JSON.parse(readFileSync(join(ROOT, 'hub/src/data/corpus.json'), 'utf8'));

test('the snapshot intent inventory is the one the hub documents declare', () => {
  assert.deepEqual(
    snapshot.intents,
    collect(),
    'the snapshot intent inventory is stale: run npm run intents:sync',
  );
});
