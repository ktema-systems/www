// The devices the sim stands in for, and the two things a room has to answer about one.
//
// The sim is where a deployment's machines stand when there is none, so it is the one place that holds a device's own
// vocabulary: what it is made of, and what it can be asked to do. The app holds neither. A project declares a unit by
// the name of the kind of device it is (`icon` in its place), the frame draws whatever that name has a glyph for, and
// the sim answers for it here. So the app learns nothing about a hexapod, and a second device is a second entry.
//
// This is the seam the `holds` atom and a turn are read through. What a member holds is a path the room is asked
// about, and for a device that path is its own name: `spiderpi-1` is the robot, `spiderpi-1/legs` its legs, and
// `spiderpi-1/legs/leg-3` the joints of one of them. What a turn to it does is its own commands, which is why a turn
// to a device answers in the device's words rather than in the sim's generic ones.
//
// The vocabulary is taken from the SpiderPi Pro's own command surface (its RPC server: arm kinematics, gait action
// groups, and the vision functions), because the sim's job is to be that robot before the robot is on the network.
// Sizes stay under the record's own limit: a reading here is 32 bytes.

import { motionNamed, type MotionOrder } from '../projects/spiderwing/tools/spiderpi';

/** One part of a device, and the parts under it. A part of a part is the same shape, which is the whole recursion. */
export interface Part {
  name: string;
  holds?: Part[];
}

/**
 * One command a device's turn reports.
 *
 * `words` is how a line asks for it rather than a second name: a turn is prose, and the words that name the work are
 * the device's own. A line whose words meet none of them runs nothing, which is the honest answer and the one a pilot
 * learns the device's commands from.
 */
export interface Command {
  /** The name the panel draws the call under. */
  tool: string;
  /** What the command is, in the device's own words. */
  label: string;
  /** The words a line names it by, lower case. */
  words: string[];
  /** The part of the device it acts on, which is where the reading it writes stands. */
  part: string;
  /**
   * What the robot is asked over its own RPC, when the command moves it.
   *
   * A movement is the robot's order (`Move`, `RunAction`, `Stand`) and not a vector of board units: the sim and the
   * real robot read one declaration, and the relay between them is `projects/spiderwing/tools/spiderpi.ts`.
   */
  motion?: MotionOrder;
  /**
   * How far the command moves the unit, in the place's own coordinates, or absent when it stands still.
   *
   * A machine that acts on the world also writes where it then stands, which is what lets the space read a move out
   * of the record instead of a scene declared ahead of the run. The step is the project's, because a yard's distances
   * belong to the yard.
   */
  moves?: [number, number];
}

/**
 * One command a line names, with the arguments it was given.
 *
 * A mark is `:tool key=value`, and the arguments are what the same command means at a place rather than at the device:
 * `:move to=gate-1` moves toward a unit, while `:move` takes the command's own default. They are kept apart from the
 * command because a command is a declaration the device makes once and the arguments belong to the line.
 */
export interface Run {
  command: Command;
  args: Record<string, string>;
}

/**
 * How many position readings one movement writes.
 *
 * A move is a path and not a jump: the record carries the ground the unit crossed, so the space draws it moving and the
 * console reads the same steps. It is also what the round harness counts, which is why the number is here rather than
 * at the writer alone.
 */
export const MOVE_STEPS = 6;

/**
 * One thing a machine's own command says to another machine in the same space.
 *
 * This is the space's own wiring, and it is declared rather than inferred: the room runs what a device's own line named
 * and writes it under the part it happened at, and what happens next is a fact about the game and not about the sim. So
 * the machine that acts says what follows, and the room runs it as a turn of its own rather than guessing from the
 * record.
 *
 * `to` names a kind the bundle stands machines for rather than a unit, because which units are in the space is the
 * place's business and a declaration naming one would be a rule about one yard. `says` is the line the told machine is
 * addressed with, and it is prose for the same reason a turn is: what runs is whatever the told machine's own words find
 * in it, which is what keeps a machine's surface its own.
 */
export interface Tell {
  /** The command of this device whose reading tells somebody. */
  when: string;
  /** The kind of machine told, which is a kind this bundle stands a machine for. */
  to: string;
  /** The line the told machine is addressed with. */
  says: string;
}

/** What the sim knows about one kind of device: the two questions a room is asked about a machine. */
export interface Device {
  parts: Part[];
  commands: Command[];
  /** What this machine's own commands say to the rest of the space, empty when it tells nobody. */
  tells: Tell[];
  /** Millimetres one gait cycle travels, which is what the rehearsal turns millimetres into place units with. */
  stride?: number;
}

const leaf = (name: string): Part => ({ name });

/** Six legs of three joints, which is the shape the hexapod's own action groups are written against. */
const LEGS: Part[] = Array.from({ length: 6 }, (_, index) => ({
  name: `leg-${index + 1}`,
  holds: ['hip', 'knee', 'foot'].map(leaf),
}));

/**
 * The SpiderPi Pro: a hexapod with a vision arm.
 *
 * Its parts are what its own program moves and reads: the arm's joints are the arm kinematics' axes, the legs are the
 * gait's six chains, the sonar is the ranging module, the vision is the pan and tilt camera the functions read, and the
 * body is the chassis' own devices, which are the ones it speaks to a person with rather than walks on. Each of the
 * four is a member a pilot opens into, so what the robot is made of is read where it is declared instead of in a panel.
 */
const SPIDER: Device = {
  parts: [
    { name: 'arm', holds: ['base', 'shoulder', 'elbow', 'wrist', 'gripper'].map(leaf) },
    { name: 'legs', holds: LEGS },
    { name: 'sonar', holds: ['distance'].map(leaf) },
    { name: 'vision', holds: ['camera', 'pan', 'tilt'].map(leaf) },
    { name: 'body', holds: ['matrix', 'speaker', 'microphone', 'gesture'].map(leaf) },
  ],
  commands: [
    { tool: 'move', label: 'walk where it was told', words: ['walk', 'move', 'go', 'forward', 'step', 'aisle', 'send', 'travel', 'toward'], part: 'legs', motion: { call: 'Move', mode: 2, direction: 0, rotation: 0, speed: 80, cycles: 8 } },
    { tool: 'run-action', label: 'run a gait action group', words: ['action', 'group', 'wave', 'dance', 'stand', 'kick', 'flip', 'twist'], part: 'legs' },
    { tool: 'avoid', label: 'step around the obstacle', words: ['avoid', 'dodge', 'clearance', 'around'], part: 'legs' },
    { tool: 'arm-move', label: 'reach and grip', words: ['arm', 'reach', 'grip', 'grasp', 'pick', 'place', 'fetch', 'carry'], part: 'arm' },
    { tool: 'arm-reset', label: 'stow the arm', words: ['reset', 'stow', 'home', 'fold'], part: 'arm' },
    { tool: 'read-tag', label: 'read the tags', words: ['tag', 'read', 'scan', 'inspect', 'fixture'], part: 'vision' },
    { tool: 'detect-color', label: 'find the colour', words: ['colour', 'color', 'find', 'block', 'sort'], part: 'vision' },
    { tool: 'track-color', label: 'track the colour', words: ['track', 'follow', 'chase', 'ball'], part: 'vision' },
    { tool: 'detect-face', label: 'look for a face', words: ['face', 'person', 'people', 'greet'], part: 'vision' },
    { tool: 'patrol', label: 'walk the patrol', words: ['patrol', 'watch', 'round', 'surveil'], part: 'vision' },
    { tool: 'read-distance', label: 'read the distance', words: ['distance', 'sonar', 'obstacle'], part: 'sonar' },
    { tool: 'set-matrix', label: 'light the matrix', words: ['light', 'led', 'glow', 'blink', 'signal'], part: 'body' },
    { tool: 'speak', label: 'say it out loud', words: ['say', 'speak', 'announce'], part: 'body' },
    { tool: 'listen', label: 'listen for a word', words: ['listen', 'hear', 'voice'], part: 'body' },
    { tool: 'read-gesture', label: 'read a gesture', words: ['gesture', 'swipe', 'proximity'], part: 'body' },
  ],
  // The sim's own robot tells nobody: a machine's wiring is a fact about the space it stands in, and this one stands in
  // whatever space is being replayed before its own machines are on the network.
  tells: [],
  stride: 50,
};

/**
 * A fixed arm on a line: it reaches, changes its tool, and holds its torque.
 *
 * Its commands are the three the maintenance robots of a cell declare, because a kind is one device: a place that gives
 * the arm a camera declares the frame as a view, and a view is not a command the arm runs.
 */
const ARM: Device = {
  parts: [
    { name: 'arm', holds: ['base', 'shoulder', 'elbow', 'gripper'].map(leaf) },
    { name: 'camera', holds: ['lens'].map(leaf) },
  ],
  commands: [
    { tool: 'move', label: 'go where it was told', words: ['move', 'go', 'drive', 'travel', 'reach', 'send', 'toward'], part: 'arm', moves: [30, 0] },
    { tool: 'tool-change', label: 'change its tool', words: ['tool', 'change', 'swap', 'gripper'], part: 'arm' },
    { tool: 'torque-control', label: 'set its torque', words: ['torque', 'force', 'grip'], part: 'arm' },
  ],
  tells: [],
};

/** Every kind of device the sim stands in for, by the name a project declares its unit's icon with. */
export const DEVICES: Record<string, Device> = {
  spider: SPIDER,
  arm: ARM,
};

/** What the sim knows about a device, or null for a kind it does not stand in for. */
export function deviceOf(icon: string | null | undefined): Device | null {
  return (icon && DEVICES[icon]) || null;
}

/**
 * The machine vocabulary a project declares of itself, by the name the place gives each kind.
 *
 * It is the same two questions the sim's own devices answer, moved into the project: what a machine is made of, and what
 * it can be asked. A project that declares none is answered by the sim's own devices, and one that declares a kind is
 * answered by its own, so a space can stand machines the sim was never written for and the number of them is the
 * project's own. A declaration is refused by name where it is read, because a command whose reading lands on no part is
 * a machine that silently does nothing, and a wrong answer is harder to see than a refusal.
 */
export function vocabularyOf(at: unknown): Record<string, Device> {
  if (at === undefined || at === null) return {};
  if (typeof at !== 'object' || Array.isArray(at)) {
    throw new Error('the sims of a project are a map of names to devices');
  }
  const out: Record<string, Device> = {};
  for (const [name, given] of Object.entries(at as Record<string, unknown>)) {
    if (given !== undefined && given !== null && (typeof given !== 'object' || Array.isArray(given))) {
      throw new Error(`the device ${name} is not a map of what it holds and what it can be asked`);
    }
    const parts = partsNamed((given as { parts?: unknown } | null)?.parts, name);
    const commands = commandsNamed((given as { commands?: unknown } | null)?.commands, name, parts);
    out[name] = {
      parts,
      commands,
      tells: tellsNamed((given as { tells?: unknown } | null)?.tells, name, commands.map((each) => each.tool)),
      ...(strideNamed((given as { stride?: unknown } | null)?.stride, name) ?? {}),
    };
  }
  // The other end of a link is held once every machine is built, because a link names a kind and the kind it names may be
  // declared after the machine that tells it: checked in the same pass, a declaration would be refused for the order its
  // own keys happen to be written in.
  for (const [name, device] of Object.entries(out)) {
    for (const tell of device.tells) {
      const target = out[tell.to];
      if (!target) {
        throw new Error(`the link ${name}/${tell.when} tells ${tell.to}, which this bundle stands no machine for`);
      }
      if (!commandsFor(target, tell.says).length) {
        throw new Error(
          `the link ${name}/${tell.when} says "${tell.says}" to ${tell.to}, and no command of ${tell.to} is named in it`,
        );
      }
    }
  }
  return out;
}

/**
 * What a machine's own commands say to the rest of the space, in the order the device declares it.
 *
 * It is asked of the commands that ran rather than of the line, because a line may name two of them and what the space
 * says next is a fact about each: a machine that walked and read in one turn tells what the walking tells and what the
 * reading tells.
 */
export function toldBy(device: Device, tools: string[]): Tell[] {
  return device.tells.filter((tell) => tools.includes(tell.when));
}

/**
 * The links a project declares of one machine, each of which has to be a command it runs and a line that lands.
 *
 * A link whose line names none of the told machine's commands is refused here rather than run and answered with nothing:
 * a declared reaction that silently does nothing is the failure this whole seam exists to make visible, because the
 * record shows a turn that was said and produced no reading and nothing says which of the two sides was wrong.
 */
function tellsNamed(at: unknown, device: string, tools: string[]): Tell[] {
  if (at === undefined || at === null) return [];
  if (!Array.isArray(at)) throw new Error(`the links of ${device} are a list`);
  return at.map((each) => {
    const one = (each ?? {}) as Partial<Tell>;
    if (
      typeof one.when !== 'string' ||
      typeof one.to !== 'string' ||
      typeof one.says !== 'string' ||
      !one.when ||
      !one.to ||
      !one.says
    ) {
      throw new Error(`a link of ${device} is not a command it runs, a kind it tells and the line it says`);
    }
    if (!tools.includes(one.when)) {
      throw new Error(`the link ${device}/${one.when} tells nobody: ${device} has no such command`);
    }
    return { when: one.when, to: one.to, says: one.says };
  });
}

/**
 * A part as a project declares it: a name, or a name and the parts under it.
 *
 * A list is the flat form and a map is the nested one, because a joint that holds nothing is the common case and a leg
 * that holds three is the one worth spelling out. Both read as the same tree, which is what the panel walks and the
 * space draws.
 */
function partsNamed(at: unknown, where: string): Part[] {
  if (at === undefined || at === null) return [];
  if (Array.isArray(at)) {
    return at.map((name) => {
      if (typeof name !== 'string') throw new Error(`a part of ${where} is not a name`);
      return { name };
    });
  }
  if (typeof at !== 'object') throw new Error(`the parts of ${where} are a list of names or a map of them`);
  return Object.entries(at as Record<string, unknown>).map(([name, holds]) => {
    const children = partsNamed(holds, `${where}/${name}`);
    return children.length ? { name, holds: children } : { name };
  });
}

/** Every part of a tree, named, which is what a command is held against. */
function everyName(parts: Part[]): string[] {
  return parts.flatMap((part) => [part.name, ...everyName(part.holds ?? [])]);
}

/** The commands a project declares for a device, each of which has to act on a part that device holds. */
function commandsNamed(at: unknown, device: string, parts: Part[]): Command[] {
  if (at === undefined || at === null) return [];
  if (!Array.isArray(at)) throw new Error(`the commands of ${device} are a list`);
  const held = new Set(everyName(parts));
  return at.map((each) => {
    const one = (each ?? {}) as Partial<Command>;
    const words = one.words;
    if (
      typeof one.tool !== 'string' ||
      typeof one.label !== 'string' ||
      typeof one.part !== 'string' ||
      !Array.isArray(words) ||
      !words.every((word) => typeof word === 'string')
    ) {
      throw new Error(`a command of ${device} is not a tool, a label, the words that name it and the part it acts on`);
    }
    if (!held.has(one.part)) {
      throw new Error(`the command ${device}/${one.tool} acts on ${one.part}, which ${device} does not hold`);
    }
    const moves = one.moves;
    if (
      moves !== undefined &&
      (!Array.isArray(moves) || moves.length !== 2 || !moves.every((step) => typeof step === 'number'))
    ) {
      throw new Error(`the command ${device}/${one.tool} moves by something that is not a pair of numbers`);
    }
    const motion = motionNamed(one.motion, device, one.tool);
    return {
      tool: one.tool,
      label: one.label,
      words: words as string[],
      part: one.part,
      ...(moves ? { moves } : {}),
      ...(motion ? { motion } : {}),
    };
  });
}

/** The gait's own stride, refused where a project declares something that is not a length. */
function strideNamed(at: unknown, device: string): { stride: number } | null {
  if (at === undefined || at === null) return null;
  if (typeof at !== 'number' || !Number.isFinite(at) || at <= 0) {
    throw new Error(`the stride of ${device} is not a positive length in millimetres`);
  }
  return { stride: at };
}

/** The part a path names, found by walking the tree from the root. */
function find(parts: Part[], path: string[]): Part | null {
  const [head, ...rest] = path;
  const part = parts.find((each) => each.name === head);
  if (!part) return null;
  return rest.length ? find(part.holds ?? [], rest) : part;
}

/**
 * What a path within a device holds.
 *
 * The path is a name within the device and not its address, because the room is asked about the device by the unit's
 * own name: `legs/leg-3` is what it is asked once `spiderpi-1` is what it is being asked about.
 *
 * A path that names no part is refused rather than answered with nothing, because an empty listing and a path that
 * does not exist are two things, and a panel that drew them the same way would hide a wrong declaration.
 */
export function partsUnder(device: Device, path: string): { name: string; dir: boolean }[] {
  const where = path.split('/').filter(Boolean);
  const part = where.length ? find(device.parts, where) : { name: '', holds: device.parts };
  if (!part) throw new Error(`this device has no part at ${path}`);
  return (part.holds ?? []).map((each) => ({ name: each.name, dir: Boolean(each.holds?.length) }));
}

/** The step a compass point takes on the board, whose y grows south. */
const COMPASS: Record<string, [number, number]> = {
  north: [0, -40],
  south: [0, 40],
  east: [40, 0],
  west: [-40, 0],
};

/**
 * The arguments a line carries, as the `key=value` pairs after its mark, the unit it names after `to`, or the compass
 * point it names.
 *
 * They are read out of the whole line rather than only the suffix because a human line may carry them too: a reader or a
 * model that says `:move to=gate-1` and one that writes `move the rover to @gate-1` are the same order. The `@` is a
 * mention and not part of the name, so it is optional wherever a unit is named.
 */
function argsOf(text: string): Record<string, string> {
  const args: Record<string, string> = {};
  for (const found of text.matchAll(/\b([a-z0-9-]+)=(\S+)/g)) args[found[1]] = found[2];
  if (Object.keys(args).length) return args;
  const aimed = /\b(?:to|toward|towards)\s+(?:the\s+)?@?([a-z0-9][a-z0-9-]*)/.exec(text);
  if (aimed) return { to: aimed[1] };
  for (const [name, [dx, dy]] of Object.entries(COMPASS)) {
    if (new RegExp(`\\b${name}\\b`).test(text)) return { dx: String(dx), dy: String(dy) };
  }
  return args;
}

/**
 * The commands a line names, each with the arguments the line gave it.
 *
 * A line the console composed is a mark, and a mark names one command. Reading it as words as well would run every
 * command that happens to share a word with the name: `:lane-run` carries `run`, which is one of the wheel-drive's
 * words, and a mark that ran two commands would leave the machine in a state the pilot did not ask for.
 */
export function runsFor(device: Device, text: string): Run[] {
  const said = text.toLowerCase().trim();
  const mark = /^:([a-z0-9-]+)((?:\s+[a-z0-9-]+=\S+)*)$/.exec(said);
  if (mark) {
    const named = device.commands.find((command) => command.tool === mark[1]);
    return named ? [{ command: named, args: argsOf(mark[2]) }] : [];
  }
  return device.commands
    // The command's own name is a word a line may name it by, and it is read as well as the words: the console composes a
    // command the machine has declared, so a name the reader could not find is a control whose press the machine answers
    // "no such command" to. A command called `set-matrix` whose words are what a person says is exactly that, and the
    // reading of a line the console wrote and the reading of a line a person wrote are then one reader.
    .filter((command) => said.includes(command.tool.toLowerCase()) || command.words.some((word) => said.includes(word)))
    .map((command) => ({ command, args: argsOf(said) }));
}

/**
 * The commands a line names, in the order the device declares them.
 *
 * A command is named by its own words rather than by a pattern, so what a line can ask for is read off the device
 * instead of guessed at, and a command added to a device is one a line can already name.
 */
export function commandsFor(device: Device, text: string): Command[] {
  return runsFor(device, text).map((run) => run.command);
}

/** Whether a command is one that moves the unit, which is what a destination or a direction may be given to. */
export function moving(command: Command): boolean {
  return Boolean(command.motion || command.moves);
}

/**
 * What a machine can be asked, in the pairs a control is drawn from.
 *
 * It is the device's own commands and not the place's declaration of them: the declaration is a list of names, while the
 * command carries what it is called and what it does. What the console draws is therefore always a line the machine can
 * run, which is what makes a press cost what the mark on it promises.
 */
export function askedBy(device: Device): { name: string; does: string }[] {
  return device.commands.map((command) => ({ name: command.tool, does: command.label }));
}

/**
 * Where a room's answer about a member's own elements comes from.
 *
 * A member the sim stands in for is asked as the machine it is, so its parts are what it holds. A member whose place
 * points its elements at somewhere other than its own name is read from the host's tree, which is where a project of
 * folders lives. A member that is neither is refused rather than answered from a directory that happens to share its name
 * or from a path that is not there, because a plausible answer to a question nobody asked is worse than a refusal.
 */
export function sourceOf(member: string, at: string, devices: Record<string, Device>): 'device' | 'tree' | 'refuse' {
  if (devices[member]) return 'device';
  return at && at !== member ? 'tree' : 'refuse';
}
