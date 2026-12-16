// The figures a run wrote, grouped the way a reader compares them: one store, its sizes down the page, its metrics across.
//
// The room already holds every number as a record. The label is the metric and the size it was measured at, the origin is
// the store that measured it, and the measure is the number and its unit. This reads them back into the shape they were
// written in and decides nothing: a metric the run did not write is absent rather than zero.

/** What a record has to say for it to be a figure: the name it was filed under and the number it reports. */
export interface Measurement {
  origin?: string;
  label?: string;
  measure?: { value: number; unit: string };
}

export interface Field {
  name: string;
  unit: string;
}

export interface Row {
  /** The size the row was measured at, or null when the run filed the number under a name that carries none. */
  size: number | null;
  values: Record<string, number>;
}

export interface Store {
  /** The origin the run filed its numbers under: the subject, and the store it measured. */
  name: string;
  /** The metrics in the order a comparison is read: times, then bytes, then the counts. */
  fields: Field[];
  rows: Row[];
}

export interface Series {
  /** The store that measured it, which is the name the line is read by. */
  name: string;
  points: { size: number; value: number }[];
}

export interface Chart {
  field: string;
  unit: string;
  series: Series[];
}

/**
 * The rank of a metric by what it counts, so the columns are the same order in every store.
 *
 * The rank is read from the name the run gave the field and not from a list of names here: a run that measures something
 * new states its own field, and a table that had to be taught the new one would be a table that drops it.
 */
function rankOf(field: string): number {
  if (field.endsWith('_us') || field.endsWith('_ms') || field.endsWith('_s')) return 0;
  if (field.endsWith('_bytes') || field === 'page_size') return 1;
  if (field.endsWith('_answers') || field.endsWith('_accesses')) return 2;
  return 3;
}

/** The figures of a run, one entry per store, in the order the run filed them. */
export function figuresOf(entries: Measurement[]): Store[] {
  const stores = new Map<
    string,
    { fields: Map<string, string>; rows: Map<number | null, Map<string, number>> }
  >();

  for (const entry of entries) {
    if (!entry.measure || !entry.origin || !entry.label) continue;
    // `metric@size` is what a measured step writes; a name with no `@` is a figure the run did not file under a size.
    const [field, at] = entry.label.split('@');
    const size = at === undefined || at === '' ? null : Number(at);
    const store = stores.get(entry.origin) ?? { fields: new Map(), rows: new Map() };
    stores.set(entry.origin, store);
    store.fields.set(field, entry.measure.unit);
    const row = store.rows.get(size) ?? new Map<string, number>();
    store.rows.set(size, row);
    row.set(field, entry.measure.value);
  }

  return [...stores.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([name, store]) => ({
      name,
      fields: [...store.fields.entries()]
        .sort(([left], [right]) => rankOf(left) - rankOf(right) || left.localeCompare(right))
        .map(([field, unit]) => ({ name: field, unit })),
      rows: [...store.rows.entries()]
        .sort(([left], [right]) => (left ?? -1) - (right ?? -1))
        .map(([size, values]) => ({ size, values: Object.fromEntries(values) })),
    }));
}

/**
 * The figures as charts: one a metric that two or more stores measured.
 *
 * A metric one store wrote is a column in that store's table and nothing more. A line with one series is not a
 * comparison, and the page this reading is migrated from draws the stores against each other here and nowhere else.
 */
export function chartsOf(stores: Store[]): Chart[] {
  const byField = new Map<string, Series[]>();
  const units = new Map<string, string>();

  for (const store of stores) {
    for (const field of store.fields) {
      // A count is a column and not a line: how many answers a query returned is a fact about the query, and the chart is
      // what the answer cost.
      if (rankOf(field.name) > 1) continue;
      units.set(field.name, field.unit);
      const points = store.rows
        .filter((row) => row.size !== null && row.values[field.name] !== undefined)
        .map((row) => ({ size: row.size as number, value: row.values[field.name] }))
      if (points.length < 2) continue;
      const series = byField.get(field.name) ?? [];
      series.push({ name: store.name, points });
      byField.set(field.name, series);
    }
  }

  return [...byField.entries()]
    .filter(([, series]) => series.length >= 2)
    .sort(([left], [right]) => rankOf(left) - rankOf(right) || left.localeCompare(right))
    .map(([field, series]) => ({ field, unit: units.get(field) ?? '', series }));
}
