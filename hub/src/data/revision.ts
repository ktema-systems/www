// What a revision reads as in a label.
//
// The corpus marks a tree with unstaged changes with `+` after the commit, and some tools write a `dirty` suffix.
// A reader sees the build as a development one, so the label says `dev` instead. The revision string itself keeps
// its marker, because it addresses the record and the run.

/** What a version label says: the revision with its dirty marker replaced by `-dev`. */
export function revisionLabel(revision: string): string {
  return revision.replace(/(?:\+|[-.]dirty)$/i, '-dev');
}
