// The runs a subject's numbers came from, read out of the room.
//
// A measurement is filed under `metric@size` with `subject/store/token` as its origin, and the reading draws the newest
// run of each subject. This is the reading, and the one thing it must not do is lose a whole subject: a page whose
// subjects resolve to no run says so rather than drawing an empty set over a volume that holds the numbers.

import { expect, test } from 'vitest';
import { latestRuns, runsIn, runsOf } from '../src/figures/runs';

const measure = (origin: string, label: string, value: number, unit = 'µs') => ({
  origin,
  label,
  measure: { value, unit },
});

test('a run is the platform, the day and the revision its origin names', () => {
  const runs = runsOf([
    measure('volume-sweep/volumes/host@20261121T105353@8b5e3a3', 'open_us@1000', 0.25),
    measure('volume-sweep/volumes/host@20261121T105353@8b5e3a3', 'open_us@10000', 0.54),
  ]);

  expect(runs).toHaveLength(1);
  expect(runs[0]).toMatchObject({
    token: 'host@20261121T105353@8b5e3a3',
    subject: 'volume-sweep',
    platform: 'host',
    at: '20261121T105353',
    revision: '8b5e3a3',
    label: 'host 261121:8b5e3a3',
  });
  // The store is what a chart compares, so the run holds the entries rewritten to it.
  expect(runs[0].measurements.map((entry) => entry.origin)).toEqual(['volumes', 'volumes']);
});

test('a dirty revision is labelled dev while the token keeps the revision it addresses', () => {
  const runs = runsOf([measure('volume-sweep/volumes/host@20261121T105353@8b5e3a3+', 'open_us@1000', 0.25)]);

  expect(runs[0].label).toBe('host 261121:8b5e3a3-dev');
  expect(runs[0].token).toBe('host@20261121T105353@8b5e3a3+');
});

test('the newest run of each subject is the one the reading draws', () => {
  const entries = [
    measure('volume-sweep/volumes/host@20261022T182403@9630d41', 'open_us@1000', 0.4),
    measure('volume-sweep/volumes/host@20261121T105353@8b5e3a3', 'open_us@1000', 0.25),
    measure('read-contract/verify/host@20261122T115948@d95a751', 'framing', 1, 'reads'),
  ];

  const newest = latestRuns(entries);
  // The subjects in the order the newest run of each appears, newest first.
  expect(newest.map((run) => run.subject)).toEqual(['read-contract', 'volume-sweep']);
  expect(newest[1].revision, 'the later run wins over the earlier one').toBe('8b5e3a3');
});

test('two runs of one revision on one day are two runs, and the second says so', () => {
  const runs = runsOf([
    measure('volume-sweep/volumes/host@20261106T165429@aa025b0', 'open_us@1000', 1),
    measure('volume-sweep/volumes/host@20261106T165507@aa025b0', 'open_us@1000', 2),
  ]);

  // Newest first, so the later run of the same name is the one that carries the numeral.
  expect(runs.map((run) => run.label)).toEqual(['host 261106:aa025b0', 'host 261106:aa025b0 #2']);
  expect(runs.map((run) => run.at)).toEqual(['20261106T165507', '20261106T165429']);
});

test("a subject's own runs are drawn without another subject's", () => {
  const entries = [
    measure('volume-sweep/volumes/host@20261121T105353@8b5e3a3', 'open_us@1000', 1),
    measure('peer-baselines/append_log/host@20261121T105643@8f7da4a', 'open_us@1000', 2),
  ];

  expect(runsIn(entries, 'peer-baselines').map((run) => run.subject)).toEqual(['peer-baselines']);
  expect(runsIn(entries, undefined)).toHaveLength(2);
});

test('a measurement filed under no run is no run, so the reading names nothing rather than a blank one', () => {
  const runs = runsOf([
    { origin: 'volume-sweep', label: 'open_us@1000', measure: { value: 1, unit: 'µs' } },
    { label: 'open_us@1000', measure: { value: 1, unit: 'µs' } },
    { origin: 'volume-sweep/volumes/host@20261121T105353@8b5e3a3' },
  ]);

  expect(runs).toEqual([]);
});
