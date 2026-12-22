// The documents the center renders, as the site needs to read them.
//
// Astro parses each file and `lib/site/documents` reads what every site reads: a title, a description, a day, a body,
// repaired where the repair is obvious and left out where it is not. This file adds what the center states on top, the
// `ktma` header and the platform vocabulary a document is checked against.
import { isText, readDocuments as readSiteDocuments, strings, text, type SourceEntry } from '../../../lib/site/documents';
import { PLATFORMS } from './taxonomy';
import { warn } from './warn';

export type { SourceEntry } from '../../../lib/site/documents';

/** What this project adds to a document. */
export interface Ktma {
  /** The subject the page is the record of, where it is not the file name. */
  id?: unknown;
  kind?: string;
  products?: unknown;
  platforms?: unknown;
  surfaces?: unknown;
  basis?: unknown;
  shows?: unknown;
  evidence?: unknown;
  source?: unknown;
  poster?: unknown;
  posterAlt?: unknown;
  status?: unknown;
  data?: unknown;
  facts?: unknown;
  demonstration?: unknown;
  command?: unknown;
  href?: unknown;
  video?: unknown;
  /** Where the grid draws the artifact, lowest first. A document without one follows the ones that have it. */
  order?: unknown;
  /** The category the page belongs to, where no kind decides it. */
  category?: unknown;
  /** The address the entry opens, when it is a page that already exists rather than one the center draws. */
  page?: unknown;
  /** The property it belongs to, in the register. */
  line?: unknown;
}

/** A document, with the header normalised and the body as Markdown. */
export interface Document {
  id: string;
  /** The file, for a message a person can act on. */
  path: string;
  title: string;
  description: string;
  date?: string;
  ktma: Ktma;
  body: string;
}

/** The platform tags a document carries, with the ones outside the vocabulary dropped and named. */
function platformsOf(path: string, value: unknown): string[] {
  const known = new Set(Object.keys(PLATFORMS));
  const names = strings(value);
  for (const name of names) {
    if (!known.has(name)) warn(`[documents] ${path}: platform "${name}" is not one the center knows; dropped`);
  }
  return names.filter((name) => known.has(name));
}

/**
 * Every document in a set, repaired or left out, with the reason printed for each.
 *
 * A note is dated and the date is what orders it, so a note without one says so where it was read. The document stays:
 * its prose is still worth publishing, and the missing day is visible rather than silently filled.
 */
export function readDocuments(entries: SourceEntry[]): Document[] {
  return readSiteDocuments(entries, { base: 'hub/src/posts' }).map((document) => {
    const ktma = (document.data.ktma ?? {}) as Ktma;
    if (ktma.demonstration !== undefined && document.date === undefined) {
      warn(`[documents] ${document.path}: a note is dated; the date is left out`);
    }
    return {
      id: document.id,
      path: document.path,
      title: document.title,
      description: document.description,
      date: document.date,
      ktma: {
        ...ktma,
        platforms: platformsOf(document.path, ktma.platforms),
        products: strings(ktma.products),
      },
      body: document.body,
    };
  });
}

/** The documents a page draws: everything but an item filed under a collection. */
export function pageDocuments(documents: Document[]): Document[] {
  return documents.filter((document) => !document.id.includes('/'));
}

/** The item's name: the last path segment, which is the address under its collection. */
export function itemName(id: string): string {
  return id.split('/').pop() ?? id;
}

export { isText, strings, text };
