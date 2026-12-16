// A human line to the space, read as tool calls on the machines that stand in it.
//
// This is the deterministic half of the same seam a model calls: the space publishes every device command as a tool
// (`tools/tool-catalogue.ts`), and this reader turns a sentence into the calls a model would have chosen. A line it
// cannot read plans nothing, which the room answers rather than filling with an invented movement.
//
// The reading is made of the devices' own vocabulary and not of a table kept beside them: a unit is named by its id, the
// stem of its id or its kind, a command by its own name or words, and a destination by another unit's name. Each unit
// reads the destination that follows its own mention, so one sentence can send two machines to two places.
//
// A movement takes the place's own arguments: `to=<unit>` arrives at that unit, and a direction takes a step of the
// board's own size. The step is here because a line about a place is read here; a device's own default step stays in its
// declaration.

export interface PlanUnit {
  id: string;
  /** The kind the place gives the unit, which is the noun a line may use instead of its name. */
  kind: string;
  /** Every tool the unit answers, with the words that name it. */
  commands: { tool: string; words: string[] }[];
  /** The tool that moves the unit, when it answers one. */
  move?: string;
  /** Every tool that moves the unit, which is what a destination or a direction may be given to. */
  moving?: string[];
}

/** One turn the line asks for: a device, and the mark that runs one of its commands. */
export interface PlanTurn {
  agent: string;
  line: string;
}

/** How far a direction moves a unit, in the place's own coordinates. */
const STEP = 40;

/** The words that ask a machine to go somewhere, which is what makes a line a movement rather than a reading. */
const GO = /\b(move|go|goes|going|send|bring|take|drive|walk|fly|sail|dive|roll|head|travel|proceed|nudge)\b/;

/** A direction in the place's own coordinates, whose y grows south. */
const COMPASS: Record<string, [number, number]> = {
  north: [0, -STEP],
  south: [0, STEP],
  east: [STEP, 0],
  west: [-STEP, 0],
};

/** `to the gate`, `toward @board`, which is where a movement is going and not who is told to work. */
const DESTINATION = /\b(?:to|toward|towards)\s+(?:the\s+)?@?([a-z0-9][a-z0-9-]*)/g;

/** A line with every destination phrase taken out, which is the text a command is read from. */
const WORK = /\b(?:to|toward|towards)\s+(?:the\s+)?@?[a-z0-9][a-z0-9-]*/g;

/** Where a unit is first named in a line, or -1 when it is not. */
function mentionAt(text: string, unit: PlanUnit): number {
  const id = unit.id.toLowerCase();
  const exact = text.indexOf(id);
  if (exact >= 0) return exact;
  for (const word of [id.split('-')[0], unit.kind.toLowerCase()]) {
    if (word.length <= 2) continue;
    const found = new RegExp(`\\b${word}s?\\b`).exec(text);
    if (found) return found.index;
  }
  return -1;
}

/** Whether a line names a unit at all. */
function names(text: string, unit: PlanUnit): boolean {
  return mentionAt(text, unit) >= 0;
}

/** The unit a destination word names, by its id, its kind, or the part of an id the word is. */
function unitAt(word: string, units: PlanUnit[]): PlanUnit | null {
  return (
    units.find((unit) => unit.id.toLowerCase() === word) ??
    units.find((unit) => unit.kind.toLowerCase() === word || `${unit.kind.toLowerCase()}s` === word) ??
    units.find((unit) => unit.id.toLowerCase().includes(word)) ??
    null
  );
}

/**
 * The unit a named unit is going to, which is the first destination after its own mention.
 *
 * Reading from the mention and not from the line is what lets one sentence send two machines to two places: "move the
 * rover to the gate and move the hexapod to the board" has one destination per machine, and a single reading of the
 * line would give both the first.
 */
function targetOf(text: string, unit: PlanUnit, units: PlanUnit[]): PlanUnit | null {
  const at = mentionAt(text, unit);
  if (at < 0) return null;
  const word = new RegExp(DESTINATION.source).exec(text.slice(at))?.[1];
  const found = word ? unitAt(word, units) : null;
  return found && found.id !== unit.id ? found : null;
}

/**
 * The most specific command of a unit that the line names, or null when it names none.
 *
 * A movement tool is not specific: it is what the line falls back to when no command of its own is named, which is what
 * keeps "move the drone" a move while "map the yard with the drone" is the mapping command. The name is read as well as
 * the words, and a longer word is a more specific reading than a shorter one.
 */
function specific(unit: PlanUnit, text: string): string | null {
  let best: { tool: string; score: number } | null = null;
  for (const command of unit.commands) {
    if (command.tool === unit.move) continue;
    const hits = command.words.filter((word) => text.includes(word));
    const score = text.includes(command.tool) ? 100 : hits.length ? Math.max(...hits.map((word) => word.length)) : 0;
    if (!score) continue;
    if (!best || score > best.score) best = { tool: command.tool, score };
  }
  return best?.tool ?? null;
}

/** The arguments a movement takes: the unit it goes to, or the compass point the line names. */
function argsFor(text: string, target: PlanUnit | null): Record<string, string> {
  if (target) return { to: target.id };
  const direction = Object.keys(COMPASS).find((name) => new RegExp(`\\b${name}\\b`).test(text));
  if (!direction) return {};
  const [dx, dy] = COMPASS[direction];
  return { dx: String(dx), dy: String(dy) };
}

/** The mark a device turn is given: the command and the arguments the line gave it. */
export function markOf(tool: string, args: Record<string, string>): string {
  const pairs = Object.entries(args).map(([key, value]) => `${key}=${value}`);
  return [`:${tool}`, ...pairs].join(' ');
}

/**
 * The turns a human line asks for, one per machine that is given work.
 *
 * A specific command stands before the movement it belongs to, so "drive the rover up the service lane" is the lane and
 * not a step. A device named only as a destination is not told to work unless the line asks it for something of its own,
 * which is what keeps "drive the rover to the gate" from opening the gate.
 */
export function planFor(text: string, units: PlanUnit[]): PlanTurn[] {
  const said = text.toLowerCase();
  // The destination phrases are not work: reading their words as commands would turn "to the gate" into opening it.
  const work = said.replace(WORK, ' ');
  const going = GO.test(work);
  const targets = [...said.matchAll(DESTINATION)]
    .map((found) => unitAt(found[1], units))
    .filter((unit): unit is PlanUnit => unit !== null);

  const out: PlanTurn[] = [];
  const add = (unit: PlanUnit, tool: string, extra: Record<string, string> = {}) => {
    if (out.some((turn) => turn.agent === unit.id)) return;
    out.push({ agent: unit.id, line: markOf(tool, extra) });
  };

  for (const unit of units) {
    const tool = specific(unit, work);
    // A unit that is only where the line is going is told nothing unless the line asks it for something of its own.
    if (!names(work, unit) && !(targets.some((each) => each.id === unit.id) && tool)) continue;
    if (!tool) {
      if (going && unit.move) add(unit, unit.move, argsFor(said, targetOf(said, unit, units)));
      continue;
    }
    const moving = unit.moving?.includes(tool) ?? false;
    add(unit, tool, moving ? argsFor(said, targetOf(said, unit, units)) : {});
  }

  // A movement that names no machine is a movement of every machine that can move, which is what "move" said to the
  // space means. It is the only reading that acts on a unit the line did not name, and it is what a demo needs when the
  // pilot says the sentence rather than the device's name.
  if (!out.length && going) {
    for (const unit of units) if (unit.move) add(unit, unit.move, argsFor(said, targets[0] ?? null));
  }

  return out;
}
