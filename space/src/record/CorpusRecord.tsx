// What a corpus record means: the run it belongs to, what the run was, and what it states.
//
// A record here is not a step of a mission and not a frame of a drone's flight. It is one observation a run made, held
// under the address the corpus computes from the record itself, and the corpus center reads thousands of them. So a
// record is opened as an observation: the claim it rests on, the run it belongs to, the store it was taken on, and where
// the page that states it lives.
//
// The frame draws the envelope around this panel and hands it the rows it derived, so nothing here restates a field the
// format already gives. What this panel adds is the reading of the name a record is filed under: `metric@size`, read as a
// metric and the ladder rung it was measured at.

import { useMemo, type ReactNode } from 'react';
import { ExternalLink } from 'lucide-react';
import { cn } from '@ssccsorg/skene-ui';
import { registerRecordPanel, type RecordPanelProps } from '@ssccsorg/skene-frame/lib/record-panels';
import { useVolume } from '@ssccsorg/skene-frame/hooks/useVolume';
import { FiguresPanel } from '../figures/panel';
import { revisionLabel, runsIn } from '../figures/runs';

/** The site that states a subject's page, which is where a record leads. */
const SITE = 'https://hub.ktema.systems';

/** `metric@size`, as the corpus writes a measurement's name. */
function nameOf(label: string): { metric: string; size: string | null } {
  const at = label.indexOf('@');
  if (at < 0) return { metric: label, size: null };
  return { metric: label.slice(0, at), size: label.slice(at + 1) };
}

/** `subject/store/run`, as the corpus files a measurement's origin. */
function originOf(origin: string): { subject: string; store: string; run: string | null } {
  const [subject = '', store = '', run] = origin.split('/');
  return { subject, store, run: run ?? null };
}

/** `platform@YYMMDDTHHMMSS@revision`, as the corpus names a run. */
function runOf(token: string): string {
  const [platform = '', at = '', revision = ''] = token.split('@');
  if (!at) return token;
  // The day is what a reader scans first and the revision is what a result is compared across: `host 261022:9630d41`.
  return `${platform} ${at.slice(2, 8)}:${revisionLabel(revision)}`;
}

function Line({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5 border-b border-border/50 px-3 py-1.5 last:border-b-0">
      <dt className="text-[10px] tracking-wide text-muted-foreground uppercase">{name}</dt>
      <dd className="text-[11.5px] break-words">{children}</dd>
    </div>
  );
}

/**
 * The figures a measurement's subject wrote, under the record that states it.
 *
 * A measurement is a comparison over a ladder of sizes, and the record is one reading of it. So the chart stands as a
 * part of the record's own detail rather than as a window of its own: a reader who opens a measurement sees the figure it
 * belongs to, and the figure is where they go to compare it across stores.
 */
function Measured({ subject }: { subject: string; entered: boolean }) {
  const received = useVolume().received;
  const runs = useMemo(() => (subject ? runsIn(received, subject) : []), [received, subject]);
  const latest = runs[0];
  if (!latest) return null;
  return (
    <div className="border-b border-border/50 px-2 py-2">
      <FiguresPanel run={latest} runs={runs} />
    </div>
  );
}

export function CorpusRecord({ record, envelope }: RecordPanelProps) {
  const label = record.label ?? '';
  const origin = record.origin ?? '';
  const measurement = useMemo(() => nameOf(label), [label]);
  const filed = useMemo(() => originOf(origin), [origin]);

  return (
    <>
      {measurement.size !== null ? (
        <>
          <Line name="metric">{measurement.metric}</Line>
          <Line name="measured at">{Number(measurement.size).toLocaleString('en-US')} records</Line>
        </>
      ) : null}
      {filed.subject ? (
        <>
          <Line name="subject">{filed.subject}</Line>
          {filed.store ? <Line name="store">{filed.store}</Line> : null}
          {filed.run ? <Line name="run">{runOf(filed.run)}</Line> : null}
        </>
      ) : null}
      {envelope.map((row) => (
        <Line key={row.label} name={row.label}>
          {row.value}
        </Line>
      ))}
      <Measured subject={filed.subject} entered={envelope.length > 0} />
      <div className="flex items-center gap-2 px-3 py-1.5 text-[11px] text-muted-foreground">
        <span className="min-w-0 flex-1 truncate" title="the record is held in the corpus, addressed by its own fields">
          held in the corpus
        </span>
        {filed.subject ? (
          <a
            href={`${SITE}/${filed.subject}`}
            target="_blank"
            rel="noreferrer"
            className={cn('flex shrink-0 items-center gap-1 hover:text-foreground')}
          >
            the page <ExternalLink className="size-3" />
          </a>
        ) : null}
      </div>
    </>
  );
}

/**
 * The panel, as this build installs it.
 *
 * The board names it in its place, so a project that reads corpus records says `recordPanel: "corpus"` and gets this
 * reading; a project that names none keeps the frame's envelope.
 */
export const CORPUS_RECORD = registerRecordPanel({
  key: 'corpus',
  label: 'an observed measurement',
  View: CorpusRecord,
});
