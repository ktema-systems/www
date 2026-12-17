// The one file that knows this build.
//
// Astro parses the documents and a build names where a deployed application is served from. Everything that decides
// what a page is, what it says and what happens to a document that does not fit lives beside this file with no import
// from Astro, so another build can hand the same documents over and draw the center.
import { getCollection } from 'astro:content';
import { readDocuments, type SourceEntry } from './documents';
import { buildArtifacts, type Artifact } from './artifacts';
import { buildNotes, type Note } from './posts';
import { buildSurfaces, type Surface } from './surfaces';
import { placements } from './placements';

function pathOf(id: string, filePath: string | undefined, base: string): string {
  const path = filePath ?? `${base}/${id}.md`;
  return path.startsWith('hub/') ? path : `hub/${path}`;
}

function sourceEntry(
  entry: { id: string; filePath?: string; data?: unknown; body?: string },
  base: string,
): SourceEntry {
  return {
    id: entry.id,
    path: pathOf(entry.id, entry.filePath, base),
    data: entry.data,
    body: entry.body,
  };
}

async function read(): Promise<ReturnType<typeof readDocuments>> {
  const [exported, local] = await Promise.all([getCollection('documents'), getCollection('local')]);
  return readDocuments([
    ...exported.map((entry) => sourceEntry(entry, 'src/posts')),
    ...local.map((entry) => sourceEntry(entry, 'src/local')),
  ]);
}

async function readFurther(): Promise<ReturnType<typeof readDocuments>> {
  const entries = await getCollection('further');
  return readDocuments(entries.map((entry) => sourceEntry(entry, 'src/further')));
}

/** Every item the corpus carries: a page in the grid, or a recorded run under `/runs`. */
export async function getItems(): Promise<Artifact[]> {
  return buildArtifacts(await read(), {
    liveSource: import.meta.env.PUBLIC_DELTA_URL,
    placements,
  });
}

/** The items the grid draws. An item filed under a collection has its own page, not a grid entry. */
export async function getArtifacts(): Promise<Artifact[]> {
  return (await getItems()).filter((artifact) => artifact.place === 'grid');
}

/** The notes, newest first. */
export async function getNotes(): Promise<Note[]> {
  return buildNotes(await read());
}

/** The planned surfaces, in the order the grid draws them. */
export async function getSurfaces(): Promise<Surface[]> {
  return buildSurfaces(await readFurther());
}
