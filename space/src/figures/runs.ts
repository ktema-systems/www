// The runs a subject's numbers came from, read out of the room rather than from a file beside the page.
//
// A measurement is filed under `metric@size`, and its origin is `subject/store/token`: the subject wrote the number, the
// store is what answered, and the token is which observation of it this is. The token is the address inside the room; the
// label is what a reader scans, `host 261022:9630d41`, with the day first and the revision after it.

import type { Measurement } from './figures';

/** One run of one subject, with its measurements rewritten to the store each was taken on. */
export interface Run {
  token: string;
  subject: string;
  platform: string;
  /** The day and time the run was made, as `YYMMDDTHHMMSS`. */
  at: string;
  revision: string;
  /** The name a reader scans: the platform, the day, and the revision. */
  label: string;
  measurements: Measurement[];
}

/** `subject/store/platform@YYMMDDTHHMMSS@revision`, which is what the board files a run's numbers under. */
const ORIGIN = /^([^/]+)\/([^/]+)\/([^@]+)@([^@]+)@(.+)$/;

/** What a run's revision reads as: a tree with unstaged changes is labelled `dev`. */
export function revisionLabel(revision: string): string {
  return revision.replace(/(?:\+|[-.]dirty)$/i, '-dev');
}

/** Every run the room holds, newest first. */
export function runsOf(entries: Measurement[]): Run[] {
  const runs = new Map<string, Run>();
  for (const entry of entries) {
    if (!entry.origin || !entry.measure || !entry.label) continue;
    const matched = ORIGIN.exec(entry.origin);
    if (!matched) continue;
    const [, subject, store, platform, at, revision] = matched;
    const token = `${platform}@${at}@${revision}`;
    const run =
      runs.get(token) ??
      ({
        token,
        subject,
        platform,
        at,
        revision,
        label: `${platform} ${at.slice(2, 8)}:${revisionLabel(revision)}`,
        measurements: [],
      } satisfies Run);
    runs.set(token, run);
    // The store is what a chart compares; the run is the set the reader is looking at.
    run.measurements.push({ ...entry, origin: store });
  }
  const ordered = [...runs.values()].sort(
    (left, right) =>
      right.at.localeCompare(left.at) ||
      right.revision.localeCompare(left.revision) ||
      right.platform.localeCompare(left.platform),
  );
  // Two runs of one revision on one day are two runs, and the second says so rather than hiding behind the first.
  const seen = new Map<string, number>();
  for (const run of ordered) {
    const at = (seen.get(run.label) ?? 0) + 1;
    seen.set(run.label, at);
    if (at > 1) run.label = `${run.label} #${at}`;
  }
  return ordered;
}

/** The runs of one subject, newest first. */
export function runsIn(entries: Measurement[], subject: string | undefined): Run[] {
  const runs = runsOf(entries);
  return subject ? runs.filter((run) => run.subject === subject) : runs;
}

/** The newest run of each subject, in the order the subjects first appear. */
export function latestRuns(entries: Measurement[]): Run[] {
  const newest = new Map<string, Run>();
  for (const run of runsOf(entries)) {
    if (!newest.has(run.subject)) newest.set(run.subject, run);
  }
  return [...newest.values()];
}
