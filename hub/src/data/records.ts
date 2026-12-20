// The corpus as the center reads it: the record a subject is evidence of.
//
// A page cites a key rather than restating a run, so this is the one place a subject is resolved to the record the
// volume holds. The newest record wins, because a later run on the same subject is the current one and the earlier
// ones stay in the volume as history.
import corpus from './corpus.json';

export interface RecordEntry {
  key: string;
  activity: string;
  subject: string;
  /** The corpus wire field; the register calls this a statement. */
  claim: string;
  revision: string;
  created: string;
  /** What the record states beside its statement: a plan, where `planned` is true. */
  ext?: { planned?: boolean };
  /** The integration surfaces the run crossed, as the volume writes them. */
  surfaces?: string[];
  /** The implementations the claim rests on, as the volume writes them. */
  implementations?: string[];
  /** The build-space cells this record is evidence for, as the volume writes them. */
  establishes?: { part: string; cell: string }[];
}

const records = (corpus.records ?? []) as RecordEntry[];

/** The newest record for a subject, where the corpus holds one. */
export function recordOf(subject: string): RecordEntry | undefined {
  let latest: RecordEntry | undefined;
  for (const record of records) {
    if (record.subject !== subject) continue;
    if (!latest || record.created > latest.created) latest = record;
  }
  return latest;
}

/**
 * When the corpus a page reads was last written: the instant of the newest coverage board, because that
 * board is the lattice the page draws, and of the newest record where the corpus holds no board.
 */
export function updatedAt(): string | undefined {
  let newest: string | undefined;
  let board: string | undefined;
  for (const record of records) {
    if (!newest || record.created > newest) newest = record.created;
    if (record.subject === 'coverage' && (!board || record.created > board)) board = record.created;
  }
  return board ?? newest;
}
