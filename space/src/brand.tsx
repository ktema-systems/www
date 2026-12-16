import type { Brand } from '@ssccsorg/skene-frame';

/** The storage's mark: a hexagon, the diamond inside it, and the six spokes that join them. */
export const MARK_VIEWBOX = 32;

// A deployment names itself; empty is the platform's name, which is Delta.
const given = (import.meta.env.VITE_BRAND as string | undefined)?.trim() ?? '';

// What the board this build carries calls its own things, stamped by the build from the board's declaration. A board that
// names a vocabulary is a different reading of this application rather than a second one, and one that names none is read
// in the frame's own words.
const vocabulary = JSON.parse(
  (import.meta.env.VITE_VOCABULARY as string | undefined) || '{}',
) as Partial<Pick<Brand, 'unit' | 'member' | 'words'>>;

export const MARK =
  'M22.5 4.74L29 16L22.5 27.26L9.5 27.26L3 16L9.5 4.74Z' +
  'M18.68 11.36L20.64 18.68L13.32 20.64L11.36 13.32Z' +
  'M22.5 4.74L18.68 11.36' +
  'M9.5 27.26L13.32 20.64' +
  'M9.5 4.74L11.36 13.32' +
  'M29 16L20.64 18.68' +
  'M3 16L11.36 13.32' +
  'M22.5 27.26L20.64 18.68';

function Mark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" role="img" aria-label="Ktema" className={className}>
      <path
        d={MARK}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}

export const brand: Brand = {
  title: given || 'DELTΔ',
  name: given || 'Delta',
  // Stamped by the build from the commit it was made from, so a reader can tell one build from another. The frame calls
  // a version it only knows as a constant a placeholder, and this is the stamp that replaces one.
  version: `v${import.meta.env.VITE_VERSION}`,
  layers: ['Ktema', 'actus', 'zedhl', 'neXus', 'chton'],
  // What this stack calls the three kinds of record. The frame's names are the engine's, and what a pilot of this stack
  // reads is its own: an observation the agent made, an action it was given or took, and a constraint it worked under.
  words: { fact: 'observation', intent: 'action', hint: 'constraint' },
  ...vocabulary,
  Mark,
  mark: { path: MARK, viewBox: MARK_VIEWBOX },
};
