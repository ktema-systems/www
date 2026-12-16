// What the figures reading draws, and which project it draws it from.
//
// The reading is about measurements, and a corpus keeps those in a project of their own. An address that names no project
// is a reader who opened `/figures` directly, and the board they landed on is the one it opened with: for a corpus that
// is the demonstrations, which write no measurements. The reading then stated that rather than drawing a chart, which is
// the layout a reader reported as broken.

import { expect, test } from 'vitest';
import type { Entry } from '@ssccsorg/skene-kernel';
import { drawnRecords } from '../src/figures/FiguresView';

const measurement = (label: string, at: number): Entry => ({
  kind: 'fact',
  at,
  origin: 'volume-sweep/host',
  label,
  measure: { value: 1, unit: 'µs' },
});

const demonstration = (at: number): Entry => ({ kind: 'fact', at, origin: 'demo/smoke', label: 'smoke' });

test('an address that names a project draws that project and nothing else', () => {
  const focused = [measurement('open_us@1000', 1)];
  const volumes = {
    'corpus-demo': { received: [demonstration(1)] },
    'corpus-bench': { received: [measurement('open_us@1000', 1)] },
  };

  expect(drawnRecords('corpus-bench', focused, volumes)).toEqual([measurement('open_us@1000', 1)]);
});

test('an address that names none draws every project, because the measurements are in one the board did not open', () => {
  const volumes = {
    'corpus-demo': { received: [demonstration(1)] },
    'corpus-bench': { received: [measurement('open_us@1000', 1), measurement('open_us@10000', 2)] },
  };

  expect(drawnRecords(null, [], volumes)).toEqual([
    demonstration(1),
    measurement('open_us@1000', 1),
    measurement('open_us@10000', 2),
  ]);
});

test('a run read twice is one row rather than two, so a chart does not count it twice', () => {
  const volumes = {
    'corpus-bench': { received: [measurement('open_us@1000', 1)] },
    'corpus-other': { received: [measurement('open_us@1000', 1)] },
  };

  expect(drawnRecords(null, [], volumes)).toHaveLength(1);
});
