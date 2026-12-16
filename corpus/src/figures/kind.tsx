// Figures, as a window kind: a measurement's own numbers drawn where the unit stands.
//
// The charts are the page's and the window's at once. A measurement is not a place with members, so its window is the
// reading itself rather than a picture of a medium: the shell has nothing to paint, and the page draws the panel at the
// window's own box. The runs of the subject are listed inside it, so the window answers what a press on the unit asks.

import { useMemo, useState } from 'react';
import { BarChart3 } from 'lucide-react';
import { registerViewKind, type WindowPage, type WindowRow } from '@ssccsorg/skene-frame/lib/view-kinds';
import { statusOf } from '@ssccsorg/skene-frame/lib/windows';
import { useVolume } from '@ssccsorg/skene-frame/hooks/useVolume';
import type { DeclaredView, UnitView, World } from '@ssccsorg/skene-kernel';
import { FiguresPanel } from './panel';
import { runsIn } from './runs';

/**
 * A declared figures view as this build holds it.
 *
 * The source is the subject whose runs the window draws, and not a file: a kind drawn from the room's own records needs
 * no address on the medium, and a declaration that names none is not this kind's.
 */
function readFigures(declared: DeclaredView): UnitView | null {
  if (!declared.src) return null;
  return {
    id: declared.id,
    kind: 'figures',
    src: declared.src,
    cells: declared.cells,
    status: statusOf(declared),
    from: declared.from,
    to: declared.to,
  };
}

/** The subject a window draws, read from the space's own declarations. */
function subjectOf(world: World, id: string): string | undefined {
  const view = world.views.find((each) => each.id === id);
  return view && 'src' in view ? view.src : undefined;
}

/**
 * The window itself, at its own box on the frame.
 *
 * The panel is the reading's own component, so a run picked here and a run drawn in the figures reading are one picture.
 * The frame's press target for a picture stands under this layer, and a chart is a thing a reader presses, so the whole
 * box is the panel's: the window is still moved by its pin and sized by its grip.
 */
function FiguresPage({ id, at, world }: WindowPage) {
  const subject = subjectOf(world, id);
  const received = useVolume().received;
  const runs = useMemo(() => runsIn(received, subject), [received, subject]);
  const [token, setToken] = useState<string | null>(null);
  const run = runs.find((each) => each.token === token) ?? runs[0];
  if (!run) {
    // The window still stands where its unit does, so a run that has not arrived reads as a window with nothing in it
    // rather than as a press that did nothing.
    return (
      <div
        data-region="figures-window"
        data-window={id}
        data-empty
        className="pointer-events-none absolute z-[70] overflow-hidden rounded-[2px] border border-border/70 bg-card/95 p-2 text-[11.5px] text-muted-foreground"
        style={{ left: at.left, top: at.top, width: at.width, height: at.height }}
      >
        {subject ?? 'this subject'} has no run in this volume.
      </div>
    );
  }
  return (
    <div
      data-region="figures-window"
      data-window={id}
      className="pointer-events-auto absolute z-[70] overflow-auto rounded-[2px] border border-border/70 bg-card/95 shadow-lg"
      style={{ left: at.left, top: at.top, width: at.width, height: at.height }}
    >
      <FiguresPanel run={run} runs={runs} pick={setToken} />
    </div>
  );
}

/** The body under a member's row: the same panel, bounded so a tree keeps its scroll. */
function FiguresBody({ view, world }: WindowRow) {
  const subject = view.kind === 'figures' && 'src' in view ? view.src : undefined;
  const received = useVolume().received;
  const runs = useMemo(() => runsIn(received, subject), [received, subject]);
  const [token, setToken] = useState<string | null>(null);
  const run = runs.find((each) => each.token === token) ?? runs[0];
  if (!run || world === null) return null;
  return (
    <div
      data-region="shows-figures"
      className="max-h-[420px] overflow-auto rounded-sm border border-border/70"
    >
      <FiguresPanel run={run} runs={runs} pick={setToken} />
    </div>
  );
}

export const FIGURES_KIND = registerViewKind({
  kind: 'figures',
  label: 'figures',
  Icon: BarChart3,
  read: readFigures,
  Page: FiguresPage,
  Row: FiguresBody,
});
