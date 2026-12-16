// What a round should be, and whether the records that arrived are it.
//
// The game is the harness the rest is developed against, so the claim it makes has to be readable and testable without a
// room: this module is the declaration walked as the room walks it, and the holding of a run's records to that walk. The
// harness (`tools/round.ts`) is the part that talks to a room and prints; what it says is here.
//
// The walk uses the same readers the room runs with (`commandsFor`, `toldBy`, `vocabularyOf`), so a harness that agrees
// with the room and a declaration that says one thing are the only ways a round can pass. What is held of the records is
// the flow and its lifecycle: the order of the machines the line reached, each one naming the line it was told, claiming
// itself once, and writing the parts its own commands act on, in that order.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { commandsFor, deviceOf, toldBy, vocabularyOf, MOVE_STEPS, type Device } from './sim-devices';

const ROOT = new URL('../', import.meta.url);

/** How deep a chain may run, which is the room's own bound (`sim-server.ts`'s `CHAIN`). */
const CHAIN = 3;

interface Unit {
  icon?: string;
  abilities?: string[];
}

interface Bundle {
  id: string;
  resources: { kind: string; at: unknown }[];
}

/** The board every project declares, read once: the vocabulary and the units are what a flow is made of. */
const board = JSON.parse(readFileSync(fileURLToPath(new URL('projects.json', ROOT)), 'utf8')) as {
  projects: Bundle[];
};

/** One turn's worth of the flow: the member, the line it is told, and the commands that line names. */
export interface Hop {
  member: string;
  line: string;
  /**
   * The commands the line named, and whether each one moves the unit.
   *
   * Whether a command moves is read from either declaration that can say it: the robot's own `motion` order or the plain
   * board `moves` step. The flow holds the record shape and not the distance, so the two are one fact here.
   */
  commands: { tool: string; part: string; moves: boolean }[];
}

/** What the wire states about one record, which is all this holds a record to. */
export interface Wire {
  seq: number;
  kind: string;
  origin?: string;
  description?: string;
  worker?: string;
  label?: string;
}

function unitsOf(bundle: Bundle): Record<string, Unit> {
  return (bundle.resources.find((resource) => resource.kind === 'place')?.at as { units?: Record<string, Unit> })
    ?.units ?? {};
}

/**
 * The flow one line sets off, in the order the room runs it.
 *
 * It is the declaration walked as the room walks it: the line's commands, what each of them tells, and what the told
 * machine runs of what it was told. A member already in the flow is not told again, which is the room's own rule (a
 * machine in a turn is not given another) and the reason a declaration that tells in a circle stops rather than never
 * returning.
 */
export function flowOf(project: string, first: string, said: string): Hop[] {
  const bundle = board.projects.find((each) => each.id === project);
  if (!bundle) throw new Error(`no project named ${project}`);
  const sims = vocabularyOf(bundle.resources.find((resource) => resource.kind === 'sims')?.at);
  const units = unitsOf(bundle);

  const machineOf = (id: string): Device | null => {
    const icon = units[id]?.icon ?? '';
    return sims[icon] ?? deviceOf(icon);
  };

  const out: Hop[] = [];
  const walk = (id: string, text: string, depth: number): void => {
    const device = machineOf(id);
    if (!device) return;
    const commands = commandsFor(device, text).map((each) => ({
      tool: each.tool,
      part: each.part,
      moves: Boolean(each.motion || each.moves),
    }));
    out.push({ member: id, line: text, commands });
    if (depth >= CHAIN) return;
    for (const tell of toldBy(device, commands.map((each) => each.tool))) {
      for (const target of Object.keys(units)) {
        if (target === id || units[target]?.icon !== tell.to) continue;
        if (out.some((hop) => hop.member === target)) continue;
        walk(target, tell.says, depth + 1);
      }
    }
  };
  walk(first, said, 0);
  return out;
}

/** What one round writes when it runs whole: a declaration and a claim a turn, a fact a command, and the path of a move. */
export function recordsOf(flow: Hop[]): number {
  return flow.reduce(
    (count, hop) => count + 2 + hop.commands.reduce((facts, command) => facts + 1 + (command.moves ? MOVE_STEPS : 0), 0),
    0,
  );
}

/** The part an address names, which is what a reading is about rather than where it stands. */
const mineOf = (wire: Wire): string => (wire.origin ?? '').split('/')[0] ?? '';

/**
 * One round's records held to the flow, or the first thing that is not it.
 *
 * The lifecycle is held on the wire and not only in the room's writer: a turn declares, is claimed, and writes, in that
 * order, and claims itself once. The reader accepts a conclusion whose declaration arrived and does not ask whether the
 * turn was claimed, so a room that skipped a step would move every panel and leave this the only place that noticed.
 */
export function heldTo(flow: Hop[], landed: Wire[]): string | null {
  const writers = landed.filter((each) => each.kind === 'intent').map((each) => each.origin ?? '');
  const expected = flow.map((hop) => hop.member);
  if (JSON.stringify(writers) !== JSON.stringify(expected)) {
    return `the round reached ${writers.join(' > ') || 'nobody'}, and the declaration says ${expected.join(' > ')}`;
  }

  for (const hop of flow) {
    const mine = landed.filter((each) => mineOf(each) === hop.member);
    const intent = mine.find((each) => each.kind === 'intent');
    if (intent?.description !== hop.line) {
      return `${hop.member} declared "${String(intent?.description)}" rather than "${hop.line}"`;
    }
    const claims = mine.filter((each) => each.kind === 'claim');
    if (claims.length !== 1) return `${hop.member} claimed itself ${claims.length} times`;
    if (claims[0]?.worker !== hop.member) {
      return `${hop.member} was claimed by ${String(claims[0]?.worker)} rather than by itself`;
    }
    const facts = mine.filter((each) => each.kind === 'fact').map((each) => each.origin ?? '');
    // A command that moves writes its reading and the path the unit crossed, in that order: the record of a move is the
    // reading plus where the unit went, and a hop that wrote only one of them is a walk the space cannot follow.
    const wanted = hop.commands.flatMap((command) => [
      `${hop.member}/${command.part}`,
      ...(command.moves ? Array.from({ length: MOVE_STEPS }, () => `${hop.member}/position`) : []),
    ]);
    if (JSON.stringify(facts) !== JSON.stringify(wanted)) {
      return `${hop.member} wrote ${facts.join(', ') || 'nothing'}, and its commands write ${wanted.join(', ')}`;
    }
    const order = mine.map((each) => each.kind);
    if (!(order[0] === 'intent' && order[1] === 'claim' && order[2] === 'fact')) {
      return `${hop.member} wrote its turn out of order: ${order.join(' > ')}`;
    }
  }
  return null;
}
