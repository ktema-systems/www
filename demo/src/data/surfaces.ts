// A surface the center will carry and does not yet.
//
// A planned surface is a document with no `ktma.kind`: it states the property the platform will prove, and its body
// holds the purpose, the procedure, the preconditions, the deliverable and the check that produces the evidence.
// Nothing here writes those sections; the document does.
import { pageDocuments, text, type Document } from './documents';
import { recordOf, type RecordEntry } from './records';
import type { Platform } from './taxonomy';
import type { Category } from './kinds';

export interface Surface {
  /** The page's address: `/<id>`, the same shape a built demonstration uses. */
  id: string;
  title: string;
  products: string[];
  platforms: Platform[];
  /** What the platform will prove once the demonstration exists. */
  statement: string;
  /** A planned surface is a plan until it is built; the tag says so. */
  category: Category;
  summary: string;
  /** The property it belongs to, in the register. */
  line?: string;
  /** Where the page stands in the grid. */
  order: number;
  /** The fact that states the plan, where the corpus holds one. */
  record?: RecordEntry;
  /** The brief, as Markdown. */
  body: string;
}

/** A planned surface, where the document is one. */
function surfaceOf(document: Document, order: number): Surface {
  const record = recordOf(document.id);
  return {
    id: document.id,
    title: document.title,
    products: document.ktma.products as string[],
    platforms: document.ktma.platforms as Platform[],
    statement: record?.claim ?? text(document.ktma.claim) ?? document.description,
    summary: document.description,
    line: text(document.ktma.line),
    order,
    body: document.body,
    category: 'planned',
    record,
  };
}

/**
 * The planned surfaces, in the order the grid draws them.
 *
 * A plan is a page the center does not carry: it states no `kind`, which is how the corpus marks work that has no
 * record yet, and `migrate-plans.sh` writes a plan fact for every one of them. A page that states a kind is drawn by
 * that kind, so it is a delivery rather than a plan.
 */
export function buildSurfaces(documents: Document[]): Surface[] {
  return pageDocuments(documents)
    .filter((document) => document.ktma.kind === undefined || document.ktma.kind === 'planned')
    .filter((document) => document.ktma.demonstration === undefined)
    .map((document, index) => {
      const order = document.ktma.order;
      return surfaceOf(document, typeof order === 'number' && Number.isFinite(order) ? order : Number.POSITIVE_INFINITY + index);
    })
    .sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));
}
