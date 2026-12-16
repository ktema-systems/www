// The pages that state a coverage cell, resolved from the corpus and checked against the export.
//
// A page states the cells it is the run for, and this file reads that declaration back. An id the
// export does not declare, a cell the export does not draw, or a cell the export does not state as
// established stop the build: a link that has to be guessed is the one thing the coverage view
// cannot carry.
//
// The corpus lets a cell carry every record that is evidence for it, and it should: a later take
// on the same part adds evidence rather than replacing it. The view carries one link per cell, so
// the newest record keeps it: a cell opens the strongest case that states it, and the counts in the
// matrix name how many cells that case establishes.
import corpus from './corpus.json';
import { getItems } from './source';
import { warn } from './warn';

export interface CoverageDeclaration {
  part: string;
  cell: string;
  /** The page that states the cell. */
  href: string;
  /** The entry that states it, for a message a person can act on. */
  from: string;
  /** The day the page's record was written; the earliest one keeps the link. */
  created: string;
}

interface ExportCell {
  kind: string;
  state: string;
}

interface ExportPart {
  id: string;
  cells: ExportCell[];
}

export async function getDeclarations(): Promise<Map<string, CoverageDeclaration>> {
  const coverage = corpus.coverage as unknown as {
    kinds: { key: string }[];
    parts: ExportPart[];
  };

  const kindKeys = new Set(coverage.kinds.map((kind) => kind.key));
  const parts = new Map(coverage.parts.map((part) => [part.id, part]));
  const items = await getItems();

  const declarations = items.flatMap((item) =>
    (item.establishes ?? []).map((target) => ({
      part: target.part,
      cell: target.cell,
      from: item.id,
      href: item.page,
      created: item.record?.created ?? '',
    })),
  );

  const byCell = new Map<string, CoverageDeclaration[]>();
  for (const declaration of declarations) {
    const part = parts.get(declaration.part);
    if (!part) {
      throw new Error(`${declaration.from} states part "${declaration.part}", which the coverage export does not declare`);
    }
    if (!kindKeys.has(declaration.cell)) {
      throw new Error(`${declaration.from} states cell "${declaration.cell}", which the coverage export does not draw`);
    }
    const state = part.cells.find((cell) => cell.kind === declaration.cell)?.state;
    if (state !== 'established') {
      throw new Error(
        `${declaration.from} is the run for ${declaration.part}:${declaration.cell}, and the coverage export states that cell ${state ?? 'not at all'}`,
      );
    }
    const key = `${declaration.part}:${declaration.cell}`;
    const list = byCell.get(key) ?? [];
    list.push(declaration);
    byCell.set(key, list);
  }

  const map = new Map<string, CoverageDeclaration>();
  for (const [key, list] of byCell) {
    // An undated declaration sorts last, so it cannot take a link from a dated one.
    list.sort((a, b) => b.created.localeCompare(a.created) || a.from.localeCompare(b.from));
    const [kept, ...rest] = list;
    if (rest.length) {
      warn(`[coverage] ${key}: /${kept.from} keeps the link; ${rest.map((each) => `/${each.from}`).join(', ')} also state it`);
    }
    map.set(key, kept);
  }

  return map;
}
