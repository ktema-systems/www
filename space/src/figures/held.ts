// What a press on a subject's record does: it opens that run's figures.
//
// A subject's rows are the runs it wrote, and a row's name is the label a reader scans, `host 261121:8b5e3a3-dev`. The
// figures reading keys a run by its token, `platform@YYMMDDTHHMMSS@revision`, so the two are joined through the runs the
// open project actually holds rather than by reading the label apart: the label is a reading of the run, and the token is
// what the run is addressed by.
//
// A row whose label names no run this project holds stays what the frame draws for a place with no link: a record a
// reader reads where it stands.

import { useRecords, registerHeldLink } from '@ssccsorg/skene-frame';
import type { Measurement } from '../figures/figures';
import { runsOf } from '../figures/runs';

/**
 * Where a row leads, given the project it is read in and the records that project has delivered.
 *
 * It is a function of its arguments rather than of the stores, so the rule can be checked without a board: the stores are
 * read once at the register below, and everything that decides the answer is here.
 */
export function figuresOf(
  address: string,
  project: string | null,
  held: Measurement[],
): string | null {
  if (!project) return null;
  // The address is `subject/label`, and the label is the run's own name, suffix and all.
  const [subject, ...rest] = address.split('/');
  const label = rest.join('/');
  const run = runsOf(held).find((each) => each.subject === subject && each.label === label);
  if (!run) return null;
  return `/figures?project=${encodeURIComponent(project)}&subject=${encodeURIComponent(run.subject)}&pick=${encodeURIComponent(run.token)}`;
}

registerHeldLink({
  key: 'corpus',
  label: 'this run, as its figures',
  // `delivered` is what the frame subscribed to, so a row is read again when the record its press needs arrives. Reading
  // the store here would answer with whatever had arrived when the row was drawn, which is nothing on a first visit.
  to: ({ address, project, delivered: _delivered }) => {
    const held = project ? (useRecords.getState().volumes[project]?.received ?? []) : [];
    return figuresOf(address, project, held);
  },
});
