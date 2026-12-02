// A collection is a folder the corpus carries: a group of items with one listing page and no claim of
// its own. The declaration states the listing's name and still; the items state the axes it aggregates.
import type { Artifact, CellTarget } from './artifacts';
import { platformsCovered, type Platform } from './taxonomy';
import { warn } from './warn';
import corpus from './corpus.json';

export interface CollectionDecl {
  id: string;
  title: string;
  summary: string;
  order?: number;
  poster?: string;
  posterAlt?: string;
}

export interface Collection extends CollectionDecl {
  page: string;
  items: Artifact[];
  products: string[];
  platforms: Platform[];
  lines: string[];
  cells: CellTarget[];
}

const declared: CollectionDecl[] = ((corpus as { collections?: CollectionDecl[] }).collections ?? []).map(
  (collection) => ({
    ...collection,
    order: typeof collection.order === 'number' ? collection.order : Number.POSITIVE_INFINITY,
  }),
);

/** The declared collections, with the items filed under each and the axes they aggregate. */
export function collectionsOf(items: Artifact[]): Collection[] {
  const out: Collection[] = [];
  for (const decl of declared) {
    const members = items.filter((item) => item.place === 'collection' && item.collection === decl.id);
    if (!members.length) {
      warn(`[collections] ${decl.id}: no item is filed under it; the listing is not drawn`);
      continue;
    }
    const lines = [
      ...new Set(members.map((item) => item.line).filter((line): line is string => Boolean(line))),
    ];
    const cells = [
      ...new Map(
        members.flatMap((item) => item.establishes ?? []).map((cell) => [`${cell.part}:${cell.cell}`, cell]),
      ).values(),
    ];
    out.push({
      ...decl,
      page: `/${decl.id}`,
      items: members,
      products: [...new Set(members.flatMap((item) => item.products))],
      platforms: platformsCovered([...new Set(members.flatMap((item) => item.platforms))]),
      lines,
      cells,
    });
  }
  return out;
}
