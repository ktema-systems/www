// What a corpus member is, opened: its name, what the place declares of it, and the record it stands for.
//
// A corpus member is a subject, not a machine. The frame's own form moves a unit on a ground and takes a branch from a
// run, and a corpus has no cockpit to fly: the record is where it stands, and nothing here is placed by a pilot. So this
// panel is an information table and nothing else, which is what the board names in its place.

import { useMemo, useState, type ReactNode } from 'react';
import { Expand, ExternalLink } from 'lucide-react';
import { cn } from '@ssccsorg/skene-ui';
import { registerMemberPanel, type MemberPanelProps } from '@ssccsorg/skene-frame/lib/member-panels';
import { useVolume } from '@ssccsorg/skene-frame/hooks/useVolume';
import { useScenario } from '@ssccsorg/skene-frame/stores/scenario';
import { FiguresPanel } from '../figures/panel';
import { runsIn } from '../figures/runs';

/** The hub that states a subject's page, which is where an entry leads. */
const SITE = 'https://hub.ktema.systems';

function Line({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5 border-b border-border/50 px-3 py-1.5 last:border-b-0">
      <dt className="text-[10px] tracking-wide text-muted-foreground uppercase">{name}</dt>
      <dd className="text-[11.5px] break-words">{children}</dd>
    </div>
  );
}

/** A unit's declared abilities, as a list a reader scans rather than a field a pilot edits. */
function abilitiesOf(unit: MemberPanelProps['unit']): string[] {
  const declared = (unit as { abilities?: unknown }).abilities;
  if (Array.isArray(declared)) return declared.filter((each): each is string => typeof each === 'string');
  if (typeof declared === 'string') return declared.split(/[\s,]+/).filter(Boolean);
  return [];
}

export function CorpusMember({ unit, holds = [] }: MemberPanelProps) {
  const abilities = abilitiesOf(unit);
  // A subject that measured something holds its runs, and a run the reader can open is the reason to list them: the
  // figures reading draws one run's charts, and a name a reader cannot press is a list to read rather than to use. The
  // label is what the record states, so the runs are matched by it rather than by a second name kept beside it.
  const received = useVolume().received;
  const project = useScenario((state) => state.projectId) ?? '';
  const runs = useMemo(() => runsIn(received, unit.id), [received, unit.id]);
  const tokenOf = useMemo(() => new Map(runs.map((run) => [run.label, run.token])), [runs]);
  // The reading is of the project this board holds the subject in, which is what the address has to name: a corpus keeps
  // its measurements in a blackboard of their own, so the subject's own name is not the project it is read from. A board
  // that names no project has no reading to link to, and the run stays text rather than becoming a link to the wrong one.
  const figuresHref = (token: string) =>
    project
      ? `/figures?project=${encodeURIComponent(project)}&subject=${encodeURIComponent(unit.id)}&pick=${encodeURIComponent(token)}`
      : null;
  const [picked, setPicked] = useState<string | null>(null);
  // The newest run is what a subject is opened on. A reader who presses another row is reading that run, and the row is
  // what says which one: the panel draws one run at a time.
  const shown = runs.find((run) => run.token === picked) ?? runs[0];
  return (
    <>
      <Line name="subject">{unit.id}</Line>
      <Line name="stands at">
        where the place sets it: this board is laid out around the shell's own middle, and a pilot does not move it
      </Line>
      <Line name="abilities">{abilities.length ? abilities.join(', ') : 'it holds records and answers nothing'}</Line>
      {runs.length && shown ? (
        <div data-region="member-figures" className="border-b border-border/50">
          <FiguresPanel run={shown} runs={runs} pick={setPicked} />
        </div>
      ) : null}
      {holds.length ? (
        <dl data-region="member-holds" className="border-b border-border/50 px-3 py-1.5">
          <dt className="mb-1 text-[10px] tracking-wide text-muted-foreground uppercase">
            records it holds
          </dt>
          <dd className="font-mono text-[11px] text-muted-foreground">
            <ul className="flex flex-col gap-0.5">
              {holds.map((name) => {
                const token = tokenOf.get(name);
                return (
                  <li key={name}>
                    {token ? (
                      <button
                        type="button"
                        onClick={() => setPicked(token)}
                        className={cn(
                          'text-left hover:text-foreground hover:underline',
                          token === shown?.token && 'text-foreground',
                        )}
                        title="this run's figures, drawn here"
                      >
                        {name}
                      </button>
                    ) : (
                      name
                    )}
                  </li>
                );
              })}
            </ul>
          </dd>
        </dl>
      ) : null}
      <div className="flex items-center gap-2 px-3 py-1.5 text-[11px] text-muted-foreground">
        <span className="min-w-0 flex-1 truncate" title="the hub states what this subject is">
          stated at the corpus hub
        </span>
        {shown && figuresHref(shown.token) ? (
          // The figures a reader wants whole are the reading rather than a panel of the rail, so the way to the whole
          // of them stands beside the way to the page.
          <a href={figuresHref(shown.token) ?? undefined} className="flex shrink-0 items-center gap-1 text-foreground">
            <Expand className="size-3" /> figures
          </a>
        ) : null}
        <a
          href={`${SITE}/${unit.id}`}
          target="_blank"
          rel="noreferrer"
          className={cn('flex shrink-0 items-center gap-1 hover:text-foreground')}
        >
          the page <ExternalLink className="size-3" />
        </a>
      </div>
    </>
  );
}

/**
 * The panel, as this build installs it.
 *
 * The board names it in its place, so a project whose members are records says `memberPanel: "corpus"` and gets this
 * reading; a project that names none keeps the frame's form.
 */
export const CORPUS_MEMBER = registerMemberPanel({
  key: 'corpus',
  label: 'a corpus subject',
  View: CorpusMember,
});
