// What the center shows.
//
// An artifact is one document under `hub/src/posts`, and this file is the adapter: it places the documents in the
// order the grid draws them and hands each page the shape it renders. Nothing here carries prose, which is what lets
// a hardware run, an FPGA board and a cockpit stand beside each other: each is a header, a body, and a name.
//
// A demonstration that is specified and not yet recorded is a separate list rather than an entry with an empty
// address, because an entry with no address would still be a page.

import { warn } from './warn';
import { isText, itemName, strings, text, type Document } from './documents';
import { KINDS, categoryOf, isCategory, type ArtifactKind, type Category } from './kinds';
import { recordOf, type RecordEntry } from './records';
import type { Placement } from './placements';
import { isImplementation, isSurface, type Implementation, type Platform, type Surface } from './taxonomy';
import type { Sortable } from '../../../lib/site/sort';

/** Re-exported for the page that maps each kind to the component that draws it. */
export type { ArtifactKind } from './kinds';

/** A build-space cell a page is the run for, by the ids the coverage export declares. */
export interface CellTarget {
  part: string;
  cell: string;
}

/** Where an entry stands: the grid's own board, or an item under a collection. */
export type Place = 'grid' | 'collection';

export interface ArtifactFact {
  label: string;
  value: string;
}

export interface Artifact {
  /** What the address names: `/runs` is this artifact's page. */
  id: string;
  /** What the surface is, rather than which product it belongs to. */
  title: string;
  /** What the surface belongs to, drawn as small tags. A cockpit runs over every stack, so it can carry more than one. */
  products: string[];
  /** Where the property is checked, drawn as the second tag row. A demonstration that spans two environments carries two. */
  platforms: Platform[];
  /** The integration surfaces the record crossed, drawn beside the platform tags. */
  surfaces?: Surface[];
  /** The implementations the claim rests on, drawn beside the surface tags. */
  implementations?: Implementation[];
  /** The one sentence the surface proves, in the words its page uses. */
  statement: string;
  /** What the page is: a demonstration, a measurement, a visual, or a plan. */
  category: Category;
  /** The address the tile opens: the entry's own page by default, or the page it already has. */
  page: string;
  /** What a reader runs or opens to check the statement. */
  evidence?: string;
  kind: ArtifactKind;
  /** What a reader learns before opening it, in one or two sentences. */
  summary: string;
  /** A live application's address, a video's file, a document's page, a run inside a set, or the source a device run names. */
  source: string;
  /** What the surface is, where the artifact says so: read-only, recorded, simulated. */
  status?: string;
  /** Where the records in it came from, when that is not a real system. */
  data?: string;
  /** The still a reader sees before opening it. */
  poster?: string;
  /** What the still shows, for a reader who cannot see it. */
  posterAlt?: string;
  /** The property it belongs to, in the register. */
  line?: string;
  /** The build-space cells this page evidences, by the ids the coverage export declares. */
  establishes?: CellTarget[];
  /** Where the page stands in the grid: the document's `ktma.order`. */
  order: number;
  /** How the site places it: a page in the grid, or an item under a collection. */
  place: Place;
  /** Another place the entry is drawn, where the site declares one. A grid entry here is a link to this item's own page, not a second entry. */
  also: Place[];
  /** The collection the item is filed under, where it is one. */
  collection?: string;
  /** The corpus record this item is evidence of, where the volume holds one. */
  record?: RecordEntry;
  /** A run's command, and where its recording can be replayed. */
  command?: string;
  href?: string;
  video?: string;
  /** The long form of a page, as Markdown, where a summary is not enough. */
  body?: string;
  /** The numbers the page states, in the order it states them. */
  facts?: ArtifactFact[];
}

const isKind = (value: unknown): value is ArtifactKind => KINDS.includes(value as ArtifactKind);

/** The subject a page is the record of: the id it states, or the file it is named by. */
function subjectOf(document: Document): string {
  const stated = document.ktma.id;
  return isText(stated) ? stated.trim() : itemName(document.id);
}

/** The build-space cells a page is the run for, read from the record its subject names.
 *
 * The page states the subject and the record states the cells, so evidence that lands later marks
 * the page without an edit, and a page with no record, or a record with no cell, links nowhere. */
function targetsOf(subject: string): CellTarget[] {
  const cells = recordOf(subject)?.establishes;
  if (!Array.isArray(cells)) return [];
  const targets: CellTarget[] = [];
  for (const row of cells) {
    if (!isText(row?.part) || !isText(row?.cell)) {
      warn(`[artifacts] ${subject}: a record's establishes needs a part and a cell; row left out`);
      continue;
    }
    targets.push({ part: row.part.trim(), cell: row.cell.trim() });
  }
  return targets;
}

/** Where the grid draws the artifact: `ktma.order`, lowest first, and the ones that state none after them. */
function orderOf(document: Document): number {
  const value = document.ktma.order;
  return typeof value === 'number' && Number.isFinite(value) ? value : Number.POSITIVE_INFINITY;
}

/** A page that cannot be drawn says so, with its path, and the grid carries the rest. */
function skip(document: Document, reason: string): undefined {
  warn(`[artifacts] ${document.path}: ${reason}; the page is not drawn`);
  return undefined;
}

function artifactOf(document: Document, liveSource?: string): Artifact | undefined {
  const artifact = document.ktma;
  if (!isKind(artifact.kind)) {
    return skip(
      document,
      `ktma.kind "${String(artifact.kind)}" is not one the center draws (${KINDS.join(', ')})`,
    );
  }
  const statement = text(artifact.shows) ?? document.description;
  // A run states where it replays in `video` or `href`; a page states `source`.
  const source = text(artifact.source) ?? text(artifact.video) ?? text(artifact.href);
  if (!source) return skip(document, 'ktma.source is missing');

  const subject = subjectOf(document);
  const record = recordOf(subject);
  const cut = document.id.indexOf('/');
  const collection = cut > 0 ? document.id.slice(0, cut) : undefined;
  const place: Place = collection ? 'collection' : 'grid';

  const facts = Array.isArray(artifact.facts)
    ? artifact.facts.filter(
        (fact): fact is ArtifactFact =>
          typeof fact === 'object' &&
          fact !== null &&
          isText((fact as ArtifactFact).label) &&
          isText((fact as ArtifactFact).value),
      )
    : undefined;

  if (artifact.category !== undefined && !isCategory(artifact.category)) {
    warn(
      `[artifacts] ${document.path}: ktma.category "${String(artifact.category)}" is not one the center draws; the kind decides`,
    );
  }

  const targets = targetsOf(subject);
  const surfaces = (record?.surfaces ?? []).filter(isSurface);
  const implementations = (record?.implementations ?? []).filter(isImplementation);

  return {
    id: document.id,
    title: document.title,
    products: strings(artifact.products),
    platforms: strings(artifact.platforms) as Platform[],
    surfaces: surfaces.length ? surfaces : undefined,
    implementations: implementations.length ? implementations : undefined,
    statement,
    evidence: text(artifact.evidence),
    kind: artifact.kind,
    category: categoryOf(artifact.kind, artifact.demonstration, artifact.category),
    // An entry may open a page that already exists at its own address, as a layout does.
    page: text(artifact.page) ?? `/${document.id}`,
    summary: document.description,
    // The cockpit is deployed on its own, so a build can point at where it moved without editing the document.
    source: artifact.kind === 'live' ? (liveSource ?? source) : source,
    status: text(artifact.status),
    data: text(artifact.data),
    poster: text(artifact.poster),
    posterAlt: text(artifact.posterAlt),
    place,
    also: [],
    collection,
    command: text(artifact.command),
    href: text(artifact.href),
    video: text(artifact.video),
    record,
    body: document.body,
    line: text(artifact.line),
    establishes: targets.length ? targets : undefined,
    order: orderOf(document),
    facts,
  };
}

/** The items filed under a collection, in the order the corpus keeps them. */
export function itemsOf(artifacts: Artifact[], collection: string): Artifact[] {
  return artifacts.filter(
    (artifact) => artifact.place === 'collection' && artifact.collection === collection,
  );
}

/** How a board orders an item: the day its newest record was written, and where the corpus keeps it. */
export function sortOf(artifact: Artifact): Sortable {
  return { key: artifact.id, date: artifact.record?.created ?? '', order: artifact.order };
}

/** Where a build serves a deployed application from, when it is not the address in the document. */
export interface BuildOptions {
  liveSource?: string;
  /** The entries the site draws in a second place, each as a link to the page it already has. */
  placements?: readonly Placement[];
}

/**
 * Applies the site's placements, and refuses one the corpus cannot satisfy.
 *
 * A placement adds a place an item is drawn in; the item itself is untouched, so the grid and the
 * listing read one document, one address and one record. A name the corpus does not file is a link
 * that would go nowhere, so the build stops rather than dropping it silently.
 */
function place(artifacts: Artifact[], placements: readonly Placement[]): void {
  for (const placement of placements) {
    const artifact = artifacts.find((item) => item.id === placement.id);
    if (!artifact) {
      throw new Error(
        `[placements] ${placement.id}: the corpus files no item under that id; the link would go nowhere`,
      );
    }
    if (artifact.place === placement.place) {
      warn(`[placements] ${placement.id}: the item already stands in the ${placement.place}; left out`);
      continue;
    }
    artifact.also.push(placement.place);
  }
}

/** The artifacts, in the order the grid draws them. */
export function buildArtifacts(documents: Document[], options: BuildOptions = {}): Artifact[] {
  const pages = documents
    .filter((document) => document.ktma.kind !== undefined)
    .sort((a, b) => orderOf(a) - orderOf(b) || a.id.localeCompare(b.id));
  const artifacts: Artifact[] = [];
  for (const page of pages) {
    const artifact = artifactOf(page, options.liveSource);
    if (artifact) artifacts.push(artifact);
  }
  if (options.placements?.length) place(artifacts, options.placements);
  return artifacts;
}
