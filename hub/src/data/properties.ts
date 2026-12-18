// The property register: what the program holds, and the evidence under each.
//
// A line is a property the program is built to hold, not a phase. The demonstrations under it are what makes the property
// readable without the source. Which line an entry belongs to is in the entry's document (`ktma.line`), so a new
// document attaches itself; a line that names an entry the center does not carry, an entry on no line, and an entry
// named on two lines are each reported and the register carries on.
import type { Artifact } from './artifacts';
import type { Surface } from './surfaces';
import type { Platform } from './taxonomy';
import { warn } from './warn';
import corpus from './corpus.json';

export interface PropertyLine {
  /** The name a document writes in `ktma.line`. */
  id: string;
  /** What the line holds, as the heading a reader scans. */
  title: string;
  /** The property in one sentence, in the words the demonstrations hold it to. */
  states: string;
}


/** The lines the corpus declares, in the order the register draws them. */
export const properties: PropertyLine[] = (corpus.properties ?? []).map((line) => ({
  id: line.id,
  title: line.title,
  states: line.states,
}));

/** The line a document names, where the register holds it. */
export function lineOf(id: string): PropertyLine | undefined {
  return properties.find((line) => line.id === id);
}

/** A line's demonstrations, resolved to the entries the center draws. */
export interface PlacedLine extends Omit<PropertyLine, 'evidence'> {
  evidence: {
    id: string;
    title: string;
    platforms: Platform[];
    poster?: string;
    page: string;
    disabled?: boolean;
  }[];
}

interface Entry {
  id: string;
  title: string;
  platforms: Platform[];
  poster?: string;
  page: string;
  line?: string;
  order: number;
  disabled?: boolean;
}

/**
 * The lines, with each entry placed by the line its document names. An entry named twice keeps its first line, an
 * entry on no line is named once, and an entry whose line does not exist is named with the line it asked for.
 */
export function placeLines(artifacts: Artifact[], surfaces: Surface[]): PlacedLine[] {
  const entries: Entry[] = [
    ...artifacts.map((artifact) => ({
      id: artifact.id,
      title: artifact.title,
      platforms: artifact.platforms,
      poster: artifact.poster,
      page: artifact.page,
      line: artifact.line,
      order: artifact.order,
    })),
    ...surfaces.map((surface) => ({
      id: surface.id,
      title: surface.title,
      platforms: surface.platforms,
      page: `/${surface.id}`,
      line: surface.line,
      order: surface.order,
      disabled: true,
    })),
  ].sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));

  const known = new Map(properties.map((line) => [line.id, line]));
  const placed = new Map<string, Entry[]>();
  for (const entry of entries) {
    if (entry.line === undefined) {
      warn(`[properties] /${entry.id} names no line; it stands in the grid and not in the register`);
      continue;
    }
    const line = known.get(entry.line);
    if (!line) {
      warn(`[properties] /${entry.id} names line "${entry.line}", which does not exist; it is not in the register`);
      continue;
    }
    const members = placed.get(entry.line) ?? [];
    members.push(entry);
    placed.set(entry.line, members);
  }

  return properties.map((line) => ({
    ...line,
    evidence: (placed.get(line.id) ?? []).map(({ id, title, platforms, poster, page, disabled }) => ({
      id,
      title,
      platforms,
      poster,
      page,
      disabled,
    })),
  }));
}
