// The order a board is read in, and the control that sets it.
//
// A board is dated, so the newest entry leads. An entry that states no day is last in both
// directions, because an entry with no date is not the oldest one either. The order the corpus
// keeps is the third choice, for the reader who wants the page as it was edited.
//
// The same comparator runs where the page is built and in the browser, so the list a reader lands
// on is the list the control says it is, before any script runs.

export type SortKey = 'newest' | 'oldest' | 'order';

export const SORTS: readonly { value: SortKey; label: string }[] = [
  { value: 'order', label: 'Corpus order' },
  { value: 'newest', label: 'Newest' },
  { value: 'oldest', label: 'Oldest' },
];

export interface Sortable {
  /** The entry's address, which breaks a tie, so two views of one board agree. */
  key: string;
  /** The day the record was written, ISO, or empty where the entry states none. */
  date: string;
  /** Where the corpus keeps the entry. */
  order: number;
}

export function compareEntries(a: Sortable, b: Sortable, key: SortKey): number {
  if (key !== 'order') {
    if (!a.date !== !b.date) return a.date ? -1 : 1;
    if (a.date !== b.date) {
      const older = a.date < b.date;
      return key === 'newest' ? (older ? 1 : -1) : older ? -1 : 1;
    }
  }
  if (a.order !== b.order) return a.order - b.order;
  return a.key.localeCompare(b.key);
}

function sortableOf(element: HTMLElement): Sortable {
  const order = element.dataset.order;
  return {
    key: element.dataset.entry ?? '',
    date: element.dataset.date ?? '',
    order: order ? Number(order) : Number.POSITIVE_INFINITY,
  };
}

/** Applies every sort control to the board it governs. Called once per page. */
export function mountSorts(): void {
  const entries = [...document.querySelectorAll<HTMLElement>('[data-entry]')];
  if (!entries.length) return;
  for (const select of document.querySelectorAll<HTMLSelectElement>('[data-sort]')) {
    select.addEventListener('change', () => reorder(entries, select.value as SortKey));
    reorder(entries, select.value as SortKey);
  }
}

// The grid and the list draw one board twice, so each parent is ordered by the same comparator
// rather than by the DOM position any one of them happens to carry.
function reorder(entries: HTMLElement[], key: SortKey): void {
  const groups = new Map<HTMLElement, HTMLElement[]>();
  for (const entry of entries) {
    const parent = entry.parentElement;
    if (!parent) continue;
    const group = groups.get(parent);
    if (group) group.push(entry);
    else groups.set(parent, [entry]);
  }
  for (const [parent, group] of groups) {
    group.sort((a, b) => compareEntries(sortableOf(a), sortableOf(b), key));
    parent.append(...group);
  }
}
