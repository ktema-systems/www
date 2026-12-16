// The figures a run wrote, read back into the shape a reader compares them in.
//
// The room holds one number a record, which is the right account of what happened and the wrong table for a comparison:
// a measurement's reader wants one store's sizes down the page and its metrics across. This is that reading, and it holds
// no list of metrics, so a run that measures something new is a column the table draws rather than one it drops.

import { expect, test } from 'vitest';
import { chartsOf, figuresOf } from '../src/figures/figures';

test('the figures are grouped by the store they were filed under, sizes down and metrics across', () => {
  const stores = figuresOf([
    { origin: 'subject/store', label: 'open_us@1000', measure: { value: 0.25, unit: 'µs' } },
    { origin: 'subject/store', label: 'write_bytes@1000', measure: { value: 485, unit: 'bytes' } },
    { origin: 'subject/store', label: 'answers@1000', measure: { value: 100, unit: 'answers' } },
    { origin: 'subject/store', label: 'open_us@10000', measure: { value: 0.51, unit: 'µs' } },
  ]);

  expect(stores).toHaveLength(1);
  expect(stores[0].name).toBe('subject/store');
  // Times first, then bytes, then counts, whatever order the run wrote them in.
  expect(stores[0].fields.map((field) => field.name)).toEqual(['open_us', 'write_bytes', 'answers']);
  expect(stores[0].fields.map((field) => field.unit)).toEqual(['µs', 'bytes', 'answers']);
  expect(stores[0].rows.map((row) => row.size)).toEqual([1000, 10000]);
  expect(stores[0].rows[0].values).toEqual({ open_us: 0.25, write_bytes: 485, answers: 100 });
});

test('a record that reports nothing is no figure, and a metric a row did not carry is absent rather than zero', () => {
  const stores = figuresOf([
    { origin: 'demo/smoke', label: 'smoke' },
    { origin: 'subject/store', label: 'open_us@1000', measure: { value: 1, unit: 'µs' } },
    { origin: 'subject/store', label: 'open_us@10000', measure: { value: 2, unit: 'µs' } },
    { origin: 'subject/store', label: 'write_us@10000', measure: { value: 3, unit: 'µs' } },
  ]);

  expect(stores.map((store) => store.name)).toEqual(['subject/store']);
  expect(stores[0].rows[0].values).toEqual({ open_us: 1 });
  expect(stores[0].rows[0].values.write_us).toBeUndefined();
});

test('a figure filed under no size stands in its own row rather than at zero', () => {
  const stores = figuresOf([{ origin: 'subject/store', label: 'build_s', measure: { value: 4, unit: 's' } }]);
  expect(stores[0].rows.map((row) => row.size)).toEqual([null]);
});

test('a chart is a metric two stores measured, and a metric one store wrote stays a column', () => {
  const charts = chartsOf(
    figuresOf([
      { origin: 'subject/a', label: 'open_us@1000', measure: { value: 1, unit: 'µs' } },
      { origin: 'subject/a', label: 'open_us@10000', measure: { value: 2, unit: 'µs' } },
      { origin: 'subject/b', label: 'open_us@1000', measure: { value: 3, unit: 'µs' } },
      { origin: 'subject/b', label: 'open_us@10000', measure: { value: 4, unit: 'µs' } },
      { origin: 'subject/a', label: 'map_bytes@1000', measure: { value: 5, unit: 'bytes' } },
      { origin: 'subject/a', label: 'map_bytes@10000', measure: { value: 6, unit: 'bytes' } },
    ]),
  );

  expect(charts.map((chart) => chart.field), 'only the comparison is a chart').toEqual(['open_us']);
  expect(charts[0].unit).toBe('µs');
  expect(charts[0].series.map((series) => series.name)).toEqual(['subject/a', 'subject/b']);
  expect(charts[0].series[1].points).toEqual([
    { size: 1000, value: 3 },
    { size: 10000, value: 4 },
  ]);
});
