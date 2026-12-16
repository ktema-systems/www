// What each chart of the measurements is, in the words the measure page states it in.
//
// This is the first migration's copy. The page and this reading describe the same lines, and one of them has to move: the
// captions belong to the corpus that states the measurement, so they become part of the figures a reader takes from the
// export, and both this reading and the page read that one answer. Until then they are here rather than nowhere, because a
// chart with no sentence under it is a picture of a number nobody explained.

/** The sentence under a chart, keyed by the field it draws. */
const CAPTIONS: Record<string, string> = {
  open_us:
    'Making the volume answerable. The append log rebuilds its address map here; the engine reads the trailer a stop wrote.',
  point_read_us:
    'One record by its own address. The append log keeps the whole address map in memory, so its lookup is constant. The engine holds no map, so it probes the segments, and that read grows with the volume.',
  range_us:
    'A contiguous tenth of the addresses, enumerated rather than counted. The engine\'s path carries no index, so it walks the log.',
  write_us: 'Appending one record, once the volume is built.',
  point_read_medium_bytes:
    'The bytes each store asked the medium for, to answer one record by its address. The engine counts its reads; the database counts the pages its pager fetched. The append log maps its file and issues no read call.',
  volume_bytes: 'The bytes a volume of that many records occupies on the medium.',
  write_bytes: 'The bytes the medium writes to append one record.',
};

/** The caption for a field no page has written one for, which says what the line is without explaining it. */
export function captionOf(field: string, unit: string): string {
  const written = CAPTIONS[field];
  if (written) return written;
  return `What ${field} came to at each size the run measured, one line a store, in ${unit || 'its own unit'}.`;
}

/** The sentence under a store's table. */
export function tableCaption(store: string): string {
  return `Every figure the run wrote for ${store}, by the size it measured. A blank cell is a metric that run did not write.`;
}
