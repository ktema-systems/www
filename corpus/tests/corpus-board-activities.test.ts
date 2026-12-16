// A corpus can grow an activity the board has never drawn. The board must stop before it
// writes, name the activity, and say where the blackboard goes.

import { spawnSync } from 'node:child_process';
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';

const tool = fileURLToPath(new URL('../tools/corpus-board.mjs', import.meta.url));
const index = fileURLToPath(new URL('../corpus/index.json', import.meta.url));

test('an activity the board does not know fails before any board is written', () => {
  const root = mkdtempSync(join(tmpdir(), 'corpus-board-'));
  try {
    mkdirSync(join(root, 'tools'));
    mkdirSync(join(root, 'corpus'));
    mkdirSync(join(root, 'projects'));
    cpSync(tool, join(root, 'tools', 'corpus-board.mjs'));

    const held = JSON.parse(readFileSync(index, 'utf8'));
    held.subjects.push({
      id: 'unknown',
      activity: 'unknown',
      category: 'demonstration',
      claim: 'x',
      revision: 'x',
      created: '2026-01-01T00:00:00Z',
      class: 'partial',
      records: [],
      planned: false,
    });
    writeFileSync(join(root, 'corpus', 'index.json'), JSON.stringify(held, null, 2));

    const run = spawnSync(process.execPath, [join(root, 'tools', 'corpus-board.mjs')], {
      encoding: 'utf8',
    });

    expect(run.status).not.toBe(0);
    expect(run.stderr).toContain('Add a blackboard to BLACKBOARDS');
    expect(readdirSync(join(root, 'projects'))).toEqual([]);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
