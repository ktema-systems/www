// A record a subject holds is a way into that run's figures, not a file to read in place.
//
// The corpus board stands each subject's runs as rows of the member's tree, and a row's name is the label a reader scans,
// `host 261121:8b5e3a3-dev`. The figures reading picks a run by its token, so the press is joined through the runs the open
// project actually holds. A row that names no run of this board is read where it stands.

import { expect, test } from 'vitest';
import { figuresOf } from '../src/figures/held';
import type { Measurement } from '../src/figures/figures';

/** One run of a subject, as the board files its numbers: the origin carries the token. */
const run = (subject: string, platform: string, at: string, revision: string): Measurement[] => [
  {
    origin: `${subject}/append_log/${platform}@${at}@${revision}`,
    label: 'open_us@1000',
    measure: { value: 1, unit: 'µs' },
  },
];

const HELD = run('volume-sweep', 'host', '20261121T105353', '8b5e3a3+');

test('a row opens the run it names, by the token the figures reading picks', () => {
  const href = figuresOf('volume-sweep/host 261121:8b5e3a3-dev', 'corpus-bench', HELD);

  expect(href).not.toBeNull();
  const query = new URLSearchParams(href!.split('?')[1]);
  expect(query.get('project')).toBe('corpus-bench');
  expect(query.get('subject')).toBe('volume-sweep');
  expect(query.get('pick')).toBe('host@20261121T105353@8b5e3a3+');
});

test('a row whose label names no run this board holds is not a press', () => {
  expect(figuresOf('volume-sweep/host 261201:deadbee', 'corpus-bench', HELD)).toBeNull();
});

test('a row of a subject this board holds no numbers for is not a press', () => {
  expect(figuresOf('archive/host 261121:8b5e3a3-dev', 'corpus-bench', HELD)).toBeNull();
});

test('a row read with no project open leads nowhere, because a reading is of a project', () => {
  expect(figuresOf('volume-sweep/host 261121:8b5e3a3-dev', null, HELD)).toBeNull();
});

test('a second run of one revision on one day keeps its own suffix, and its own token', () => {
  const twice = [
    ...run('volume-sweep', 'host', '20261106T120000', 'aa025b0+'),
    ...run('volume-sweep', 'host', '20261106T130000', 'aa025b0+'),
  ];

  // `runsOf` is newest first, so the later run carries no suffix and the earlier one is the second of the two.
  expect(figuresOf('volume-sweep/host 261106:aa025b0-dev', 'corpus-bench', twice)).toContain(
    encodeURIComponent('host@20261106T130000@aa025b0+'),
  );
  expect(figuresOf('volume-sweep/host 261106:aa025b0-dev #2', 'corpus-bench', twice)).toContain(
    encodeURIComponent('host@20261106T120000@aa025b0+'),
  );
});
