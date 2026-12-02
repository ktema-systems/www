// The pages that state a coverage cell, resolved from the corpus and checked against the export.
//
// A page states the cells it is the run for, and this file reads that declaration back. An id the
// export does not declare, a cell the export does not draw, a cell the export does not state as
// established, or two pages on one cell all stop the build: a link that has to be guessed is the
// one thing the coverage view cannot carry.
import corpus from './corpus.json';
import { getItems } from './source';

export interface CoverageDeclaration {
  part: string;
  cell: string;
  /** The page that states the cell. */
  href: string;
  /** The entry that states it, for a message a person can act on. */
  from: string;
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
    })),
  );

  const map = new Map<string, CoverageDeclaration>();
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
    const other = map.get(`${declaration.part}:${declaration.cell}`);
    if (other) {
      throw new Error(`${declaration.from} and ${other.from} both state ${declaration.part}:${declaration.cell}`);
    }
    map.set(`${declaration.part}:${declaration.cell}`, declaration);
  }

  return map;
}
