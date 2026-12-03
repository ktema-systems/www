// The documents a site renders, as the site needs to read them.
//
// A build hands over what Astro parsed: a name, a file, a header, a body. This file decides what a page may do with it. A
// document is repaired where the repair is obvious (a missing title is the file name, a missing description is the first
// line of the body) and left out where it is not, and every one of those decisions is printed with the document's path.
// A build never stops for a document: a page that cannot be drawn is a page that is not drawn.
//
// The corpus hub and the blog read their Markdown through this file, so a fix to the repair belongs in one place.
import { warn } from './warn';

/** One document as a build hands it over: the name, the file, the parsed header, the body. No framework. */
export interface SourceEntry {
  id: string;
  /** The file, as the build names it. */
  path?: string;
  data?: unknown;
  body?: string;
}

/** A document, with the header normalised and the body as Markdown. */
export interface ReadDocument {
  id: string;
  /** The file, for a message a person can act on. */
  path: string;
  title: string;
  description: string;
  date?: string;
  /** The header as the document wrote it, for the fields only a site knows. */
  data: Record<string, unknown>;
  body: string;
}

export interface ReadOptions {
  /** Where the entries are read from, for a message a person can act on. */
  base?: string;
  /** Whether a document is expected to carry a day, so a missing one is reported and left off the page. */
  dated?: boolean;
}

export const isText = (value: unknown): value is string => typeof value === 'string' && value.trim() !== '';

export function text(value: unknown): string | undefined {
  return isText(value) ? value.trim() : undefined;
}

export function strings(value: unknown): string[] {
  return Array.isArray(value) ? value.filter(isText) : [];
}

/** The file, as a person at the root of the repository reads it. */
function pathOf(entry: SourceEntry, base: string): string {
  return entry.path ?? `${base}/${entry.id}.md`;
}

/** A document that is not drawn says so, with the file and the reason, and the build carries on. */
function discard(path: string, reason: string): undefined {
  warn(`[documents] ${path}: ${reason}; the page is not drawn`);
  return undefined;
}

function repair(path: string, message: string): void {
  warn(`[documents] ${path}: ${message}`);
}

/** A title from the file name: `one-node-any-scale` becomes `One node any scale`. */
function titleFromId(id: string): string {
  const words = id.split('/').pop()!.replace(/[-_]+/g, ' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** The first line of the body that carries prose, for a document that states no description. */
function firstLine(body: string): string {
  const line = body
    .split('\n')
    .map((candidate) => candidate.trim())
    .find((candidate) => candidate !== '' && !candidate.startsWith('#') && !candidate.startsWith('<'));
  return line ?? '';
}

function dateOf(value: unknown, path: string, dated: boolean): string | undefined {
  if (value === undefined || value === null || value === '') {
    if (dated) repair(path, 'a document is dated; the date is left out');
    return undefined;
  }
  const date = value instanceof Date ? value : new Date(String(value));
  if (Number.isNaN(date.getTime())) {
    repair(path, `date "${String(value)}" is not a day; left out`);
    return undefined;
  }
  return date.toISOString().slice(0, 10);
}

function read(entry: SourceEntry, options: Required<ReadOptions>): ReadDocument | undefined {
  const path = pathOf(entry, options.base);
  const data = (entry.data ?? {}) as Record<string, unknown>;
  const body = entry.body ?? '';

  if (!isText(data.title)) {
    if (body === '' && !isText(data.description)) {
      return discard(path, 'no title and nothing to read it from');
    }
    repair(path, 'no title; the file name is used');
  }
  if (!isText(data.description)) {
    const line = firstLine(body);
    if (line === '') return discard(path, 'no description and no prose in the body');
    repair(path, 'no description; the first line of the body is used');
  }

  return {
    id: entry.id,
    path,
    title: text(data.title) ?? titleFromId(entry.id),
    description: text(data.description) ?? firstLine(body),
    date: dateOf(data.date, path, options.dated),
    data,
    body,
  };
}

/** Every document in a set, repaired or left out, with the reason printed for each. */
export function readDocuments(entries: SourceEntry[], options: ReadOptions = {}): ReadDocument[] {
  const resolved = { base: 'src/posts', dated: false, ...options };
  const documents: ReadDocument[] = [];
  for (const entry of entries) {
    const document = read(entry, resolved);
    if (document) documents.push(document);
  }
  return documents;
}
