// The measurements, as the figures they are: one chart a comparison, and each store's numbers under them.
//
// A measurement is not a place with members. It is a table and a set of lines: the same workload at a ladder of sizes,
// measured by each store that claims to hold it, and a reader compares a metric across the stores that wrote it. The
// record reading draws one number a row and pages sixteen at a time, which is an account of what happened and not a
// comparison, so a project whose subject is a measurement names this reading instead.
//
// The reading draws the newest run of each subject. A run a reader picks is a window of the subject rather than a page,
// and the panel both of them draw is one component, so the page and the window cannot disagree about a chart. An address
// that names a subject draws that one alone, which is what a subject's own row opens.

import { useEffect, useMemo, useRef, useState } from 'react';
import { Table } from 'lucide-react';
import { registerReading } from '@ssccsorg/skene-frame/lib/readings';
import { useVolume } from '@ssccsorg/skene-frame/hooks/useVolume';
import { useRecords } from '@ssccsorg/skene-frame/stores/records';
import type { Entry } from '@ssccsorg/skene-kernel';
import { FiguresPanel } from './panel';
import { latestRuns, runsOf } from './runs';

/**
 * The project the address names, read once when the window opens.
 *
 * The frame writes the project it settles on into its own address, so this is the same answer its router took. It is
 * read here rather than through the frame's hook because that hook also loads the board, and a reading drawing that
 * turns a board load into a render turns the window into a loop.
 */
function askedProject(): string | null {
  if (typeof window === 'undefined') return null;
  return new URLSearchParams(window.location.search).get('project');
}

/**
 * The run the address names, if it names one.
 *
 * A run's address is the token its rows are filed under, `platform@YYMMDDTHHMMSS@revision`, and an entry that opens a
 * run hands that over rather than the subject alone: a reader who pressed a run in the ledger lands on that run's
 * charts, not on the newest one the subject wrote.
 */
function askedRun(): { subject: string; token: string } | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const token = params.get('pick');
  const subject = params.get('subject');
  return token && subject ? { subject, token } : null;
}

/**
 * The subject the address names, when it names one without a run.
 *
 * A subject's own row opens its figures rather than one run's of them: a reader who pressed `volume-sweep` came for that
 * measurement, and the reading draws the newest run it has. A name this board holds no numbers for is not a subject of
 * the reading, so the address that names an unknown one draws what an address that names none draws.
 */
function askedSubject(): string | null {
  if (typeof window === 'undefined') return null;
  return new URLSearchParams(window.location.search).get('subject');
}

/**
 * The records the reading draws.
 *
 * The address names the project this reading is of, which is what the hub's link carries. An address that names none is
 * a reader who opened `/figures` directly, and the board they landed on is the one it opened with: for a corpus that is
 * the demonstrations, which write no measurements, so the reading stated that and drew no chart while the measurements
 * sat in a project of their own. With nothing named, every open project's records are read as one list.
 *
 * A run can be in more than one volume when the frame has read it twice, and a chart drawn from a repeated row is a
 * number counted twice. A measurement's address is what it counts and where in the run it stands.
 */
export function drawnRecords(
  asked: string | null,
  focused: Entry[],
  volumes: Record<string, { received: Entry[] }>,
): Entry[] {
  if (asked) return focused;
  const seen = new Set<string>();
  return Object.values(volumes)
    .flatMap((volume) => volume.received)
    .filter((entry) => {
      const id = `${entry.origin ?? ''}|${entry.label ?? ''}|${entry.at}`;
      if (seen.has(id)) return false;
      seen.add(id);
      return true;
    });
}

export function FiguresView() {
  const [asked] = useState(askedProject);
  const [askedPick] = useState(askedRun);
  const focused = useVolume(asked).received;
  const volumes = useRecords((state) => state.volumes);
  const received = useMemo(() => drawnRecords(asked, focused, volumes), [asked, focused, volumes]);
  const runs = useMemo(() => runsOf(received), [received]);
  const newest = useMemo(() => latestRuns(received), [received]);
  const [picked, setPicked] = useState<Record<string, string>>(
    () => (askedPick ? { [askedPick.subject]: askedPick.token } : {}),
  );
  // Who the address names, which is where the reading puts the focus rather than what it draws. A subject's row is a way
  // into its figures, not a page of its own: the reader arrives on the reading every subject is drawn by, and what the
  // press buys is that the one they asked for is the one in front of them.
  const singled = useState(askedSubject)[0];
  // The subject a reader came for is held while the reading settles, and let go once they move on: the address names a
  // press and not a filter, so switching to another run must not pull the page back.
  const focus = useRef<string | null>(singled);
  const landed = useRef(false);
  useEffect(() => {
    if (landed.current || !focus.current) return;
    const panel = document.querySelector<HTMLElement>(`[data-figures-subject="${CSS.escape(focus.current)}"]`);
    if (!panel) return;
    landed.current = true;
    panel.scrollIntoView({ block: 'start', behavior: 'smooth' });
    // Focus follows the scroll so a reader on a keyboard continues from where the page moved them, and the panel is given
    // a ring so the move reads as one: the reading is the same reading, and what changed is which subject it is on.
    panel.setAttribute('tabindex', '-1');
    panel.focus({ preventScroll: true });
  }, [singled, newest.length]);

  if (!newest.length) {
    return (
      <div className="flex min-h-0 flex-1 items-center justify-center p-6 text-[11.5px] text-muted-foreground">
        {singled
          ? `${singled} wrote no measurements this board holds.`
          : 'This run wrote no measurements.'}
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-auto p-3">
      {newest.map((latest) => {
        const same = runs.filter((run) => run.subject === latest.subject);
        const run = same.find((each) => each.token === picked[latest.subject]) ?? latest;
        return (
          <div
            key={latest.subject}
            data-figures-subject={latest.subject}
            className="rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
          >
            <FiguresPanel
              run={run}
              runs={same}
              pick={(token) => setPicked((held) => ({ ...held, [latest.subject]: token }))}
            />
          </div>
        );
      })}
    </div>
  );
}

/**
 * The figures, as a reading a project asks for.
 *
 * A table of measurements is a claim about a space and not a picture of one, so it is carried where the project in force
 * names it: the room that states its figures lists this reading, and every other project draws what it drew before.
 */
export const FIGURES = registerReading({
  key: 'figures',
  path: '/figures',
  View: FiguresView,
  asked: true,
  button: { order: 11, title: 'figures', Icon: Table },
});
