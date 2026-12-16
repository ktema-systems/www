// The sim: the space's machines answer as agents, over the channel the chat panel speaks.
//
// The record server replays a project's own scenario. This adds the other half of a deployment, the
// conversation, and it does not invent a second cast to do it: the participants are the entities the place
// declares (a servo-drive, a maintenance arm) plus the project itself as a workspace, so a turn sent to a
// machine is the same act the board already draws. What a turn writes is an FIH record on the same stream,
// which is the point: a project's files and a servo-drive are two payloads under one envelope.
//
//   node --import tsx tools/sim-server.ts        # or: npm run sim
//
//   GET  /v1/agents | /v1/threads | /v1/threads/{id} | /v1/pending
//   POST /v1/chat | /v1/notes | /v1/cancel | /v1/resolve
//   ws   /stream?project=drive      the record, replayed and then appended to
//   ws   /chat?project=drive        the room: progress, and the calls waiting for a decision

import { readdir, readFile } from 'node:fs/promises';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer, type WebSocket } from 'ws';
import { keyOf } from '@ssccsorg/skene-kernel';
import type { Agent, Message, PendingCall, Progress, ThreadSummary } from '@ssccsorg/skene-frame/lib/channel';
import { parseScenario } from '@ssccsorg/skene-kernel';
import type { Entry, NodeKind, Place, UnitPlace } from '@ssccsorg/skene-kernel';
import { askedBy, commandsFor, deviceOf, moving, partsUnder, runsFor, sourceOf, toldBy, vocabularyOf, MOVE_STEPS, type Command, type Device, type Run } from './sim-devices';
import { planFor, markOf, type PlanTurn, type PlanUnit } from './coordination';
import { judge, policyBook, type PolicyBook, type Refusal } from './policy';
import { planByModel, catalogueOf, type ModelConfig } from './tool-catalogue';
import { DEFAULT_STRIDE, poseAfter, unitPerMm } from '../projects/spiderwing/tools/spiderpi';
import type { HoldsAsk } from '@ssccsorg/skene-frame/lib/channel';

const ROOT = new URL('../', import.meta.url);
const PORT = Number(process.env.SIM_PORT ?? 8790);
const DEFAULT_PACE = 130;
/**
 * The tree this room lists for what a member holds.
 *
 * The sim stands where a device's own storage stands, so what it lists is the host's own disk rather than a set of
 * names made up here: a repository a project names is a repository that exists, and a path that is not there is an
 * empty listing. The default is the directory the repositories live in, which is where this checkout's siblings are.
 */
// Normalised through `resolve` because `fileURLToPath` keeps the trailing separator of a directory URL, and a root
// that ends in one would make the containment test below read as `Documents//kletos` against `Documents/`, which no
// real path ever starts with.
const FILES_ROOT = resolve(fileURLToPath(new URL('../../../../', import.meta.url)));
/** How much of a directory is answered at a time, which is the walk's own cap on the other side of this contract. */
const FILES_CAP = 200;
/**
 * The robot the room drives, when there is one.
 *
 * A movement order is the SpiderPi Pro's own (`Move`, `RunAction`, `Stand`), so a line in the space names one vocabulary
 * whether the space is a rehearsal or a bench. The room keeps its own pose from that order. It does not drive a robot:
 * what reaches one is `klet device control`, and a demo server that posted to a robot would be a second writer.
 */

/** How many entries of a conversation the room answers with when it is not told how many. */
const THREAD_CAP = 40;
/** The wall clock the scenario's own seconds are read against, so a thread's times are reproducible. */
const T0 = Date.UTC(2026, 9, 11, 3, 14, 0);

interface Document {
  opens?: string;
  projects: { id: string; resources: { kind: string; at: unknown }[] }[];
}

interface Thread {
  summary: ThreadSummary;
  messages: Message[];
}

/** One file a room has taken for a conversation: the name a chip draws, the size, and the bytes the turn is given. */
interface Filed {
  name: string;
  bytes: number;
  data: Buffer;
}

interface Room {
  project: string;
  agents: Agent[];
  threads: Map<string, Thread>;
  /** The project's record: the scenario, and every record a turn has added since. */
  log: Entry[];
  /**
   * How much of the log is the scenario's own, which is everything before this. The rest is what a turn wrote,
   * and holding the two apart is what lets the file be read again without throwing the conversation away.
   */
  read: number;
  /**
   * What this room was read from: the scenario's own text and the project's own declaration of itself.
   *
   * A scenario edited under a running sim is a different run, and the sim is left running for hours while the
   * scenarios are edited: without this, the room built at the first connection answers every later one, and the
   * space shows a run that is no longer in the file. Both halves are in it because a project is told which file
   * to read by the board and what to read by the file itself, and either changing is a run this room no longer
   * holds. The text itself rather than a modification time, because it is already in hand and it cannot be
   * missed by two writes inside one tick of a clock.
   */
  source: string;
  /** The clock the engine's own seconds continue from, which is where a written record is placed. */
  clock: number;
  /**
   * The units the sim stands in for, by the name the place gives them.
   *
   * A unit whose icon names a device is one the sim answers for rather than one the disk answers about: what it holds
   * is its own parts, and a turn to it runs its own commands. It is held here because what a listing and a turn are
   * asked about is a unit of this project.
   */
  devices: Record<string, Device>;
  /** The kind of each member, by name, which is what a refusal about one is said in. */
  kinds: Record<string, string>;
  /**
   * The place's rules, by kind of unit.
   *
   * It is the project's declaration and not the sim's own: a device on the network is guarded by whatever stands in
   * front of it, and the guard's rules are the deployment's. The sim reads them so a rehearsal refuses what the
   * hardware would, and a run that passes here is a run the device will take.
   */
  policy: PolicyBook;
  /** What the place declares of each unit, which is the spec an entity resource serves. */
  units: Record<string, UnitPlace>;
  /**
   * Where each unit stands, in the place's own coordinates.
   *
   * The sim is the machine while there is no machine, so this is the position a command moves from. It is read from
   * the place when the room is built and written back to the record on every move, which is what keeps the space's
   * picture of a unit and the unit's own readings from being two answers.
   */
  positions: Record<string, [number, number]>;
  /** Where each unit faces, in degrees counter-clockwise from east, which is what a turn changes. */
  headings: Record<string, number>;
  /** Place units per millimetre, read from the geography the place declares. */
  unitPerMm: [number, number];
  /** The place's view box, which is the ground a unit is kept on. */
  view: [number, number, number, number];
  pending: PendingCall[];
  /**
   * The files taken for this project's conversations, by the id a line carries back.
   *
   * A file is taken before the line that carries it is said, which is why the room holds the bytes and the line holds an
   * id: what the window sent is kept here rather than handed back on every turn.
   */
  attachments: Map<string, Filed>;
  busy: Set<string>;
  seq: number;
}

const rooms = new Map<string, Room>();
const recordSockets = new Map<string, Set<WebSocket>>();
const roomSockets = new Map<string, Set<WebSocket>>();

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const iso = (at: number) => new Date(T0 + at * 1000).toISOString();
const keep = (value: number, low: number, high: number) => Math.min(Math.max(value, low), high);

/** How long the room waits between the position readings of one move, in milliseconds. */
const MOVE_PACE = 50;

/** How far short of a named destination a unit stops, so that two units do not stand on one mark. */
const ARRIVE_SHORT = 12;

/**
 * Where a unit named by a line stands, by its id, its kind, or the part of an id the line used.
 *
 * A destination is a name in the space and not an address: `to=gate-1` and `to=gate` are the same place, and a line that
 * says the kind is read as the one unit of that kind when there is one. Only units the room has a position for are
 * considered, because a name is a place only where the place stands something.
 */
function atUnit(room: Room, word: string): [number, number] | null {
  const ids = Object.keys(room.positions);
  const exact = ids.find((id) => id.toLowerCase() === word);
  const kind = ids.find((id) => room.kinds[id] === word);
  const part = ids.find((id) => id.toLowerCase().includes(word));
  const found = exact ?? kind ?? part;
  return found ? room.positions[found] : null;
}

// The board this room answers for: the one the launcher named, and the exhibition's when it named none. A room that
// read `projects.json` whatever the app was built with answered for a board nobody was looking at.
const BOARD = process.env.DELTA_BOARD ?? 'projects.json';

async function document(): Promise<Document> {
  return JSON.parse(await readFile(new URL(BOARD, ROOT), 'utf8')) as Document;
}

/**
 * One project's record text and the place it declares: the two resources this server reads by name.
 *
 * The source is what the room that reads it is keyed on, and it is the project's own declaration of itself
 * beside the text, so a project that is pointed at another file, or given another place, is a room the sim reads
 * again. Both are read on every call and not cached here: they are the two small files a project is, and reading
 * them is what makes the answer the files' rather than a memory of them.
 */
async function declared(project: string): Promise<{ text: string; place: Place; sims: Record<string, Device>; policy: PolicyBook; source: string }> {
  const board = await document();
  const entry = board.projects.find((each) => each.id === project);
  if (!entry) throw new Error(`no project named ${project}`);
  const record = entry.resources.find((resource) => resource.kind === 'record')?.at;
  const place = entry.resources.find((resource) => resource.kind === 'place')?.at;
  const sims = entry.resources.find((resource) => resource.kind === 'sims')?.at;
  const policy = entry.resources.find((resource) => resource.kind === 'policy')?.at;
  if (typeof record !== 'string') throw new Error(`project ${project} declares no record`);
  const text = await readFile(new URL(record, ROOT), 'utf8');
  return {
    text,
    place: (place ?? {}) as Place,
    sims: vocabularyOf(sims),
    policy: policyBook(policy),
    source: `${JSON.stringify(entry)}\n${text}`,
  };
}

/**
 * What is under a path, which is the host's own tree read one directory deep.
 *
 * The path is resolved under the root and refused when it climbs out of it: this reads the disk the process runs on, and
 * a room that followed `..` would be a room that lists anything the process can reach.
 */
async function disk(dir: string): Promise<{ name: string; dir: boolean }[]> {
  const under = resolve(FILES_ROOT, dir);
  if (under !== FILES_ROOT && !under.startsWith(FILES_ROOT + sep)) {
    throw new Error(`the path ${dir} is outside the tree this room lists`);
  }
  const entries = await readdir(under, { withFileTypes: true });
  return entries
    .filter((entry) => !entry.name.startsWith('.'))
    .sort(
      (left, right) =>
        Number(right.isDirectory()) - Number(left.isDirectory()) || left.name.localeCompare(right.name),
    )
    .map((entry) => ({ name: entry.name, dir: entry.isDirectory() }));
}

/**
 * What is under a member's own path, which a machine answers for itself and everything else answers from the disk.
 *
 * The member decides, and `sourceOf` decides it: a member the sim stands in for is asked as the machine it is, a member
 * whose place points at a folder is read from that folder, and a member that is neither is refused. The refusal is the
 * answer and not a gap, because the alternative answers a question about a robot with the contents of a directory that
 * happens to share its name.
 */
async function lower(ask: HoldsAsk, room: Room, max: number): Promise<{ name: string; dir: boolean }[]> {
  const source = sourceOf(ask.member, ask.at, room.devices);
  if (source === 'refuse') {
    throw new Error(
      `the sim stands in for no device of the kind ${room.kinds[ask.member] ?? 'unknown'}, ` +
        `so it cannot say what ${ask.member} holds`,
    );
  }
  const device = room.devices[ask.member];
  const rows =
    source === 'device' && device ? partsUnder(device, ask.dir) : await disk([ask.at, ask.dir].filter(Boolean).join('/'));
  // What is answered leads with the member, which is the name the window reads and the name a line about an element
  // leads with: an address that did not say whose element it is would not be resolvable by anything.
  return rows.slice(0, Math.max(0, max)).map((row) => ({
    name: [ask.member, ask.dir, row.name].filter(Boolean).join('/'),
    dir: row.dir,
  }));
}

/**
 * A project's room, built from what the project already declares.
 *
 * The agents are the place's own: the workspace stands for the project's files, and a unit stands for
 * itself when the place says it can be asked to do something. A unit that declares no abilities is a reading
 * and not a participant, which is why the store and the areas are not in this list while a camera that can
 * be asked for a frame is.
 *
 * The threads are seeded from the scenario's declarations, because a run that has already happened is a
 * conversation that has already been had: a declaration is what somebody said, and the fact it produced is
 * what came back.
 */
async function roomFor(project: string): Promise<Room> {
  const { text, place, sims, policy, source } = await declared(project);
  const held = rooms.get(project);
  if (held && held.source === source) return held;

  const parsed = parseScenario(text);
  const machines: Agent[] = Object.entries(place.units ?? {})
    .filter(([, unit]) => (unit.abilities ?? []).length > 0)
    .map(([id, unit]) => ({
      id,
      kind: unit.icon ?? 'unit',
      status: 'ready' as const,
      // An agent asks before it writes when what it can be asked to do changes the world. Reading is free and
      // a machine that has to be approved before it reads is a machine nobody asks anything, so the gate is
      // on the abilities that act: a tool change, a setpoint, a dose, a move.
      capabilities: { approval: /tool-change|setpoint-write|(?:^|\s)move(?:\s|$)|dose-deliver|wheel-drive|gait-run|array-walk/.test((unit.abilities ?? []).join(' ')) },
    }));

  const agents: Agent[] = [
    // The project is an entity like any other: a workspace, whose payload is the files it holds. That is
    // what makes a folder and a servo-drive two kinds in one space rather than two systems.
    { id: project, kind: 'workspace', status: 'ready', capabilities: { approval: false } },
    ...machines,
  ];

  // The units the sim answers for itself, which are the ones whose icon names a kind of device it stands in for. The
  // project's own vocabulary is read first and the sim's own devices stand behind it, and the fallback stops at the kind:
  // a project that declares one machine keeps the sim's own for the rest, and declaring a name is how a project replaces
  // one. So a project cannot take a machine away, which is the granularity chosen here and not an accident of the loop.
  // Every member is named beside them, because a path that opens with a member's name is a question about that member
  // and one the sim has no device for is a question it refuses rather than answers from the host's tree.
  const devices: Record<string, Device> = {};
  const kinds: Record<string, string> = {};
  // Where the units start: a place may declare a unit in several scenes, and the last one it declares is where the run
  // has left it. The sim continues from there rather than from the opening scene, because a live turn happens at the
  // end of the file and not at its first scene.
  const positions: Record<string, [number, number]> = {};
  const headings: Record<string, number> = {};
  for (const [id, unit] of Object.entries(place.units ?? {})) {
    const device = sims[unit.icon ?? ''] ?? deviceOf(unit.icon);
    if (device) devices[id] = device;
    kinds[id] = unit.icon ?? 'unit';
    const last = Object.values(unit.at ?? {}).at(-1) as [number, number] | undefined;
    if (last) positions[id] = [last[0], last[1]];
    headings[id] = unit.heading ?? 0;
  }
  const view = (place.view ?? [0, 0, 520, 176]) as [number, number, number, number];
  const scale = unitPerMm(place);

  // The declarations the file itself makes. They are told apart from the ones a conversation made by the id
  // the file gives them, which is a count of the file's own declarations and cannot name a turn.
  const made = new Map<string, Thread>();
  let serial = 0;
  for (const event of parsed.events) {
    if (event.kind !== 'intent') continue;
    const agent = event.worker ?? project;
    const id = `t${(serial += 1)}`;
    const said = event.description ?? event.label ?? 'a declaration';
    const messages: Message[] = [
      { id: `${id}-1`, thread_id: id, role: 'user', content: said, at: iso(event.at) },
    ];
    if (event.claim) {
      messages.push(toolCall(id, 2, said, 'complete', `record-claim`, `${event.claim.worker} took the declaration`, iso(event.at)));
    }
    if (event.produced) {
      messages.push({
        id: `${id}-3`,
        thread_id: id,
        role: 'assistant',
        content: `${event.produced.kind.toUpperCase()} ${event.produced.label ?? ''} written to the record`,
        at: iso(event.at),
      });
    }
    made.set(id, {
      summary: {
        id,
        agent,
        title: said.slice(0, 40),
        message_count: messages.length,
        created_at: iso(event.at),
        activity_at: iso(event.at),
        // The conversation is of the work the declaration named, which is what a panel scopes its list by. The
        // address is the reader's own key, the same one the record's declaration carries, so the two sides of the
        // room agree on it without either naming the other's spelling.
        work: keyOf(event),
      },
      messages,
    });
  }

  const end = (parsed.events.at(-1)?.at ?? 0) + 1;

  // A file read again under a room the sim had already made. The run is the file's and is replaced whole,
  // because that is what the file is; the conversation and the records the turns wrote are the room's own and
  // stay, because they are not in the file and would be gone. The room is updated rather than built again
  // because a turn in flight holds this object, so a second room would leave that turn writing to one nobody reads.
  if (held) {
    const written = held.log.slice(held.read);
    held.agents = agents;
    held.devices = devices;
    held.kinds = kinds;
    held.policy = policy;
    held.units = place.units ?? {};
    held.positions = positions;
    held.headings = headings;
    held.unitPerMm = scale;
    held.view = view;
    for (const [id, thread] of made) held.threads.set(id, thread);
    held.log = [...parsed.events, ...written];
    held.read = parsed.events.length;
    held.source = source;
    held.clock = Math.max(held.clock, end);
    return held;
  }

  const room: Room = {
    project,
    agents,
    devices,
    kinds,
    policy,
    units: place.units ?? {},
    positions,
    headings,
    unitPerMm: scale,
    view,
    threads: made,
    log: parsed.events,
    read: parsed.events.length,
    source,
    clock: end,
    pending: [],
    attachments: new Map(),
    busy: new Set(),
    seq: 0,
  };

  rooms.set(project, room);
  return room;
}

function toolCall(threadId: string, step: number | string, name: string, status: string, label: string, body: string, at: string): Message {
  return {
    id: `${threadId}-${step}`,
    thread_id: threadId,
    role: 'assistant',
    content: `**Tool Call: ${label}**\nStatus: ${status}\n\n${body}`,
    entry_type: 'tool_call',
    tool_name: name,
    tool_status: status,
    at,
  };
}

function say(kind: 'progress' | 'pending' | 'agents' | 'threads', project: string, payload: unknown): void {
  const message = JSON.stringify({ type: kind, ...(payload as object) });
  for (const socket of roomSockets.get(project) ?? []) {
    if (socket.readyState === socket.OPEN) socket.send(message);
  }
}

function append(room: Room, event: Entry): void {
  room.log.push(event);
  const wire = toWire(event, (room.seq += 1));
  for (const socket of recordSockets.get(room.project) ?? []) {
    if (socket.readyState === socket.OPEN) socket.send(JSON.stringify(wire));
  }
}

/** A record is flat on the wire: a cycle cannot go over a socket, so the two labels travel instead. */
function toWire(event: Entry, seq: number) {
  return {
    seq,
    kind: event.kind as NodeKind,
    at: event.at,
    origin: event.origin,
    bytes: event.bytes,
    cycle: event.cycle,
    label: event.label,
    content: event.content,
    description: event.description,
    worker: event.kind === 'intent' ? undefined : event.worker,
    fromLabel: event.fromLabel,
    producedLabel: event.produced?.label,
    producedByLabel: event.producedBy?.label,
  };
}

/**
 * What a turn wrote into the space: the same envelope the engine writes, one per thing it touched.
 *
 * What a machine touches is its own: a device runs the commands its line named, and every other agent writes the
 * generic reading it stands for. That is the one place a device's own vocabulary decides what lands in the record,
 * and it is why a turn to a hexapod leaves readings under its legs and its camera rather than under a servo drive's
 * parts.
 */
async function noteWritten(room: Room, agent: Agent, text: string, producedBy: Entry | null): Promise<Entry[]> {
  const device = room.devices[agent.id];
  if (device) return ranCommands(room, agent, runsFor(device, text), producedBy);
  const written: Entry[] = [];
  const words = text.toLowerCase();
  const touched =
    agent.kind === 'workspace'
      ? ['files', 'notes']
      : [words.includes('bearing') ? 'bearing' : 'cycle', 'trace'];
  for (const part of touched) {
    const at = (room.clock += 40);
    const entry: Entry = {
      kind: 'fact',
      at,
      origin: `${agent.id}/${part}`,
      bytes: part === 'trace' ? 96 : 12,
      cycle: room.seq,
      label: `${agent.id}/${part}/${at}`,
      producedBy,
    };
    written.push(entry);
    append(room, entry);
  }
  return written;
}

/**
 * What running a device's own commands leaves behind: one reading per command, where that command acts.
 *
 * A command that names no part of the device writes nothing, which is what makes the device's own declaration the
 * whole of what it can be asked for rather than a suggestion.
 *
 * A move writes its path and not only its end: `MOVE_STEPS` position readings, paced apart, so the stream carries the
 * unit crossing the ground and every surface reads the same motion. The pace is wall time and the record's clock is its
 * own, because the sim is the machine and a step of the board has no duration the place declares.
 */
async function ranCommands(room: Room, agent: Agent, runs: Run[], producedBy: Entry | null): Promise<Entry[]> {
  const written: Entry[] = [];
  // The rules this unit's kind is held to. A kind the project imposes nothing on is a unit the place does not guard.
  const policy = room.policy[room.kinds[agent.id] ?? agent.kind];
  for (const run of runs) {
    const command = run.command;
    const at = (room.clock += 40);
    const entry: Entry = {
      kind: 'fact',
      at,
      origin: `${agent.id}/${command.part}`,
      bytes: 32,
      cycle: room.seq,
      // A fact the room writes about a turn is named and says what produced it. A record with no name is a record nothing
      // downstream can be read against, and the chain a reader draws is made of exactly these two facts.
      label: `${agent.id}/${command.tool}/${at}`,
      producedBy,
    };
    written.push(entry);
    append(room, entry);

    // A command that moves the unit writes where it then stands, after the reading it acted on. The reading says what
    // happened and the position says where, so the space reads a move out of the record instead of a scene declared
    // ahead of the run.
    //
    // Three declarations reach this. A `to` is where the line said to go, and it is the board's own reading: the unit
    // arrives at the named unit's position. A direction is a step of the line's own size. Without either, a `motion` is
    // the robot's own order, in millimetres and degrees, and a `moves` is the plain board step a device that is not a
    // SpiderPi declares, chosen in that order because a device that has a motion is speaking about its own body.
    if (!moving(command)) continue;

    const from = room.positions[agent.id] ?? [room.view[0] + room.view[2] / 2, room.view[1] + room.view[3] / 2];
    const asked = run.args;
    const destination = asked.to ? atUnit(room, asked.to) : null;
    const dx = Number(asked.dx);
    const dy = Number(asked.dy);
    const aimed = destination ? [destination[0] - from[0], destination[1] - from[1]] : null;
    const reach = aimed ? Math.hypot(aimed[0], aimed[1]) : 0;
    // A unit told to go to another stops short of it: arriving on the mark would draw two units as one, and a machine
    // standing beside what it came to look at is the reading the place wants anyway.
    const ratio = reach ? Math.max(0, reach - ARRIVE_SHORT) / reach : 0;
    const step: [number, number] | null = aimed
      ? [aimed[0] * ratio, aimed[1] * ratio]
      : Number.isFinite(dx) || Number.isFinite(dy)
        ? [Number.isFinite(dx) ? dx : 0, Number.isFinite(dy) ? dy : 0]
        : null;
    let wanted: [number, number];
    let next: [number, number];
    let heading: number | null = null;
    if (step) {
      // A destination is the place's own reading and not the robot's order, so the robot is not sent one: a machine
      // that is told to arrive somewhere is driven by the real path when there is one, and the sim records it here.
      wanted = [from[0] + step[0], from[1] + step[1]];
      next = [
        keep(wanted[0], room.view[0], room.view[0] + room.view[2]),
        keep(wanted[1], room.view[1], room.view[1] + room.view[3]),
      ];
    } else if (command.motion) {
      const order = command.motion;
      const device = room.devices[agent.id];
      const moved = poseAfter(
        { x: from[0], y: from[1], heading: room.headings[agent.id] ?? 0 },
        order,
        { unitPerMm: room.unitPerMm, stride: device?.stride ?? DEFAULT_STRIDE },
      );
      wanted = [moved.x, moved.y];
      next = [
        keep(wanted[0], room.view[0], room.view[0] + room.view[2]),
        keep(wanted[1], room.view[1], room.view[1] + room.view[3]),
      ];
      heading = moved.heading;
    } else {
      const [stepX, stepY] = command.moves as [number, number];
      wanted = [from[0] + stepX, from[1] + stepY];
      next = [
        keep(wanted[0], room.view[0], room.view[0] + room.view[2]),
        keep(wanted[1], room.view[1], room.view[1] + room.view[3]),
      ];
    }

    // The place's guard, which stands where a device's own would. A refused command reaches no robot and moves
    // nothing, and its refusal is written where the movement would have been, so the record answers why a unit
    // stayed where it was.
    const refusal = judge(policy, from, wanted);
    if (!refusal.allowed) {
      writeDenial(room, agent, command, refusal, producedBy, written);
      continue;
    }
    if (heading !== null) room.headings[agent.id] = heading;
    const steps = Math.hypot(next[0] - from[0], next[1] - from[1]) > 0.5 ? MOVE_STEPS : 1;
    for (let index = 1; index <= steps; index += 1) {
      const point: [number, number] = [
        from[0] + ((next[0] - from[0]) * index) / steps,
        from[1] + ((next[1] - from[1]) * index) / steps,
      ];
      room.positions[agent.id] = point;
      writePosition(room, agent, point, producedBy, written);
      if (index < steps) await sleep(MOVE_PACE);
    }
  }
  return written;
}

/** One position reading, which is where a unit stood after one step of a move. */
function writePosition(
  room: Room,
  agent: Agent,
  point: [number, number],
  producedBy: Entry | null,
  written: Entry[],
): void {
  const at = (room.clock += 40);
  const moved: Entry = {
    kind: 'fact',
    at,
    origin: `${agent.id}/position`,
    bytes: 16,
    cycle: room.seq,
    label: `${agent.id}/position/${at}`,
    content: `${Math.round(point[0] * 10) / 10},${Math.round(point[1] * 10) / 10}`,
    producedBy,
  };
  written.push(moved);
  append(room, moved);
}

/**
 * The place's decision about one command, written where a reading is.
 *
 * A refused command is a fact like any other: it stands under the unit, it names the turn that asked, and its reading
 * says which rule refused it. That is what lets the space say why nothing moved without asking whoever asked, and it is
 * the record an audit reads the answer out of.
 */
function writeDenial(
  room: Room,
  agent: Agent,
  command: Command,
  refusal: Refusal,
  producedBy: Entry | null,
  written: Entry[],
): void {
  const at = (room.clock += 40);
  const denied: Entry = {
    kind: 'fact',
    at,
    origin: `${agent.id}/policy`,
    bytes: 32,
    cycle: room.seq,
    label: `${agent.id}/policy/${at}`,
    content: `denied ${command.tool} ${refusal.rule} ${refusal.detail}`,
    producedBy,
  };
  written.push(denied);
  append(room, denied);
}

function linesOf(written: Entry[]): string {
  return written.map((entry) => `${entry.kind.toUpperCase()} ${entry.origin} ${entry.bytes} bytes @ ${entry.at}`).join('\n');
}

/**
 * What a device answers with, which is its own commands or the list of them.
 *
 * A line that named none of them runs none, and the answer says so and says what it can be asked: a device that
 * answered everything would be a device whose own surface a pilot never learns.
 */
function deviceSaid(agent: Agent, device: Device, commands: Command[], written: Entry[]): string {
  if (!commands.length) {
    const can = device.commands.map((each) => each.tool).join(', ');
    return `Nothing in that line is a command of mine, so I ran none of them and wrote nothing to the record.\n\nI am asked with one of these: ${can}.`;
  }
  // A refusal is the place's and not the device's, and it is said as one: the answer that reported a command as run
  // while the record holds no movement would leave a pilot reading two accounts of one turn.
  const denied = written.filter((entry) => entry.origin === `${agent.id}/policy`);
  const refused = denied.length
    ? `\n\nThe place refused ${denied.length} of them, so those did not move:\n\n\`\`\`\n${denied
        .map((entry) => entry.content)
        .join('\n')}\n\`\`\``
    : '';
  return `I ran ${commands.length} of my own commands and wrote them back.\n\n\`\`\`\n${linesOf(written)}\n\`\`\`\n\nEvery one of them is under \`${agent.id}\`, so it stands where the ${agent.kind} stands.${refused}`;
}

/**
 * The units a human line may name, as their own devices answer it.
 *
 * The project itself is left out: it is the member a line is said to when the line is addressed to the space, and it has
 * no device, so it plans rather than moves. A unit the sim does not stand in for is left out for the same reason.
 */
function planUnits(room: Room): PlanUnit[] {
  return room.agents.flatMap((agent) => {
    const device = room.devices[agent.id];
    if (!device) return [];
    const movingTools = device.commands.filter(moving).map((command) => command.tool);
    return [
      {
        id: agent.id,
        kind: room.kinds[agent.id] ?? agent.kind,
        commands: device.commands.map((command) => ({ tool: command.tool, words: command.words })),
        move: device.commands.find((command) => command.tool === 'move')?.tool ?? movingTools[0],
        moving: movingTools,
      },
    ];
  });
}

/**
 * What an entity resource serves: what the place declares of the unit, what its machine answers, and where it stands.
 *
 * It is read from the room and not from the record, because it is the current reading rather than a history: the record
 * stream is what tells a client that the reading changed (`stream?live=1`), and this is what it then asks for.
 */
function entitySnapshots(room: Room) {
  return Object.entries(room.units).map(([id, unit]) => {
    const device = room.devices[id];
    return {
      id,
      kind: room.kinds[id] ?? unit.icon ?? 'unit',
      role: unit.role ?? null,
      status: room.busy.has(id) ? 'busy' : 'ready',
      abilities: unit.abilities ?? [],
      commands: device ? askedBy(device) : [],
      position: room.positions[id] ?? null,
      heading: room.headings[id] ?? null,
      views: unit.views ?? [],
      holdsAt: unit.holdsAt ?? id,
    };
  });
}

/** The model a line may be planned with, read from the environment and absent when none is configured. */
function modelConfig(): ModelConfig | null {
  const url = process.env.KLETOS_MODEL_URL;
  const model = process.env.KLETOS_MODEL;
  if (!url || !model) return null;
  return { url, model, key: process.env.KLETOS_MODEL_KEY };
}

/**
 * The turns a line asks for: the model's when one is configured and answers, and the deterministic reader's otherwise.
 *
 * This is the console's whole reading of a sentence, and it is one place because a model is an optional reading of the
 * same tools and not a second pipeline. A model that is unreachable, slow, or returns a tool the space does not stand
 * leaves the line to the reader, which is what keeps a console usable with no model at all.
 */
async function planLine(text: string, units: PlanUnit[]): Promise<PlanTurn[]> {
  const config = modelConfig();
  if (config) {
    try {
      const planned = await planByModel(text, units, config);
      if (planned?.length) return planned;
    } catch (error) {
      console.warn(`the model did not plan the line, reading it here: ${String(error)}`);
    }
  }
  return planFor(text, units);
}

/**
 * One turn, as the sim plays it: what was read, what bounded the reading, what the agent decided, and the
 * records it wrote. The steps are emitted one at a time so the panel shows a turn arriving rather than a
 * finished answer appearing, which is what the real turn loop looks like from the outside.
 */
async function runTurn(
  room: Room,
  agent: Agent,
  thread: Thread,
  text: string,
  timer: number,
  chain = 0,
  fromLabel?: string,
): Promise<Entry[]> {
  const emit = (messages: Message[], done = false) => {
    const progress: Progress = { agent: agent.id, thread_id: thread.summary.id, messages, done };
    say('progress', room.project, progress);
  };
  const at = () => iso(room.clock);

  // The number this turn's entries carry, which is what keeps them from being the turn before it.
  //
  // A thread is a conversation, so two of its turns have one shape and would write one set of ids: a reader that tells an
  // entry by its id, which is what the console's join and React's own key both do, takes the second turn's report for the
  // first turn's and draws neither. The turn then looks unanswered while it is answered, which is the worst way for this
  // to be wrong. The room's own counter is the one place ids are made unique, so it is what the mark is.
  const mark = (room.seq += 1);
  const entry = (step: number) => `${mark}-${step}`;

  // The declaration this turn is, and the claim it took. A record with no name is one nothing can be read against, so the
  // turn names itself and hangs every fact it writes off that name: the chain the strip at the foot of the frame draws is
  // made of exactly these, and a turn that wrote unnamed facts would move the panels and leave the chain standing still.
  const intent: Entry = {
    kind: 'intent',
    at: (room.clock += 20),
    origin: agent.id,
    label: `${agent.id}/${mark}`,
    description: text,
    worker: agent.id,
    fromLabel,
    bytes: 32,
    cycle: mark,
  };
  append(room, intent);
  const claim: Entry = {
    kind: 'claim',
    at: (room.clock += 20),
    origin: agent.id,
    label: String(intent.label),
    worker: agent.id,
    bytes: 16,
    cycle: mark,
  };
  append(room, claim);

  const draft: Message[] = [];
  const step = (message: Message) => {
    draft.push(message);
    emit([...draft]);
  };

  // A line said to the project itself is the pilot's line to the space, and the project is the one member with no device:
  // it plans the line into the device turns it names and runs them at once. The plan is written as one fact of the
  // project's own, so the record says what was read out of the sentence before the devices answer with their readings.
  // A line the planner cannot read is not turned into an invented plan; the generic answer below is what a pilot gets.
  if (agent.id === room.project) {
    const plan = await planLine(text, planUnits(room));
    if (plan.length) {
      room.busy.add(agent.id);
      try {
        step(
          toolCall(
            thread.summary.id,
            entry(10),
            'dispatch',
            'running',
            'plan the turns',
            'reading the units the line names',
            at(),
          ),
        );
        // The plan is read and the machines start at once; the pause is only what lets the plan paint before the
        // readings arrive, not a wait the machines need.
        await sleep(Math.min(timer, 80));

        const planAt = (room.clock += 40);
        const planEntry: Entry = {
          kind: 'fact',
          at: planAt,
          origin: `${agent.id}/plan`,
          bytes: 64,
          cycle: mark,
          label: `${agent.id}/plan/${planAt}`,
          content: plan.map((turn) => `${turn.agent}:${turn.line}`).join(' '),
          producedBy: intent,
        };
        append(room, planEntry);

        step(
          toolCall(
            thread.summary.id,
            entry(11),
            'dispatch',
            'complete',
            `the plan, ${plan.length} turns`,
            plan.map((turn) => `${turn.agent} ${turn.line}`).join('\n'),
            at(),
          ),
        );
        draft.push({
          id: `${thread.summary.id}-${entry(12)}`,
          thread_id: thread.summary.id,
          role: 'assistant',
          content:
            `I read the line and dispatched ${plan.length} turns.\n\n\`\`\`\n${plan
              .map((turn) => `${turn.agent} ${turn.line}`)
              .join('\n')}\n\`\`\`\n\n` +
            'They run at once, and each device answers with its own claim and reading.',
          at: at(),
        });
        await sleep(Math.min(timer, 40));
        emit([...draft], true);
        thread.messages.push(...draft);
        thread.summary.message_count = thread.messages.length;
        thread.summary.activity_at = at();
        say('threads', room.project, { threads: [...room.threads.values()].map((each) => each.summary) });

        await Promise.all(
          plan.map((turn) => {
            const target = room.agents.find((each) => each.id === turn.agent);
            if (!target) return Promise.resolve();
            const targetThread = threadFor(room, target, turn.line, agent.id);
            // A dispatched device reacts as soon as it is told, while the project's own plan stays readable: the wait a
            // pilot watches a conversation with is not a wait a machine needs before it moves.
            return runTurn(room, target, targetThread, turn.line, Math.min(timer, 80), 1, planEntry.label);
          }),
        );
      } finally {
        room.busy.delete(agent.id);
        say('agents', room.project, {
          agents: room.agents.map((each) => ({ ...each, status: room.busy.has(each.id) ? 'busy' : 'ready' })),
        });
      }
      return [];
    }
  }

  // What a device was asked for, read off its own commands before the turn starts: the call the panel draws, the
  // record that lands, and the words the answer is given in are all the device's own instead of the sim's generic ones.
  const device = room.devices[agent.id] ?? null;
  const commands = device ? commandsFor(device, text) : [];
  const asked = commands[0] ?? null;
  const tool = asked?.tool ?? 'write-record';
  // What the completion step is called. A device turn is the commands a line named, so the label names all of them
  // rather than the first: the reading below it is every command's, and a call named for one of two would say the
  // other's record came from nowhere.
  const label = device
    ? commands.map((each) => each.label).join(' then ') || 'no such command'
    : 'write the reading';
  const ran = device ? commands.map((each) => each.tool).join('+') || 'no-command' : 'write-record';

  room.busy.add(agent.id);
  let written: Entry[] = [];
  try {
    step(toolCall(thread.summary.id, entry(10), 'read-record', 'running', 'read the record', 'reading the newest facts', at()));
    await sleep(timer);

    const needs = agent.capabilities.approval && /replace|change|set|write/.test(text);
    if (needs) {
      step(toolCall(thread.summary.id, entry(11), tool, 'awaiting', asked?.label ?? 'replace the bearing', 'the call is waiting for a decision', at()));
      const call: PendingCall = {
        agent: agent.id,
        tool_call_id: `call-${room.seq}-${draft.length}`,
        platform_thread_id: thread.summary.id,
        tool_name: tool,
        detail: asked ? `${asked.label}, on its ${asked.part}` : 'replace the bearing on the line',
      };
      room.pending.push(call);
      say('pending', room.project, { agent: agent.id, pending: room.pending });
      room.busy.delete(agent.id);
      // A blocked turn is not finished: it stands until somebody answers it, and the answer resumes it.
      resumable.set(call.tool_call_id, () => {
        step(toolCall(thread.summary.id, entry(12), tool, 'complete', asked?.label ?? 'replace the bearing', 'allowed', at()));
        void finish(room, agent, thread, text, draft, timer, mark, chain, intent);
      });
      return [];
    }

    written = await noteWritten(room, agent, text, intent);
    step(toolCall(thread.summary.id, entry(11), ran, 'complete', label, linesOf(written), at()));
    draft.push({
      id: `${thread.summary.id}-${entry(12)}`,
      thread_id: thread.summary.id,
      role: 'assistant',
      content: device
        ? deviceSaid(agent, device, commands, written)
        : `I read the newest facts and wrote ${written.length} back.\n\n\`\`\`\n${linesOf(written)}\n\`\`\`\n\nEvery one of them is under \`${agent.id}\`, so it stands where the ${agent.kind} stands.`,
      at: at(),
    });
    await sleep(timer);
    emit([...draft], true);
    thread.messages.push(...draft);
    thread.summary.message_count = thread.messages.length;
    thread.summary.activity_at = at();
    say('threads', room.project, { threads: [...room.threads.values()].map((each) => each.summary) });
    await told(room, agent, text, chain, timer, written);
  } finally {
    room.busy.delete(agent.id);
    say('agents', room.project, { agents: room.agents.map((each) => ({ ...each, status: room.busy.has(each.id) ? 'busy' : 'ready' })) });
  }
  return written;
}

/**
 * How many links deep the space goes on its own after a turn.
 *
 * A link runs a turn, and a turn fires the links of what it ran, so a declaration that tells in a circle is a space that
 * talks to itself for ever. What bounds it is the room and not the declaration, for the same reason a reading of a tree
 * bounds its own depth: the room is what runs, and a bound written at a caller would be a second opinion about how far
 * one declaration reaches. Three hops is what a round of the yard reads as: a machine acts, what it did is read, what was
 * read is scored, and the round is one chain.
 */
const CHAIN = 3;

/**
 * What the space says next: the links a machine's own commands fire, each run as a turn of the machine that is told.
 *
 * The told machine is addressed with the line the link declares and answers in its own words, so the chain is read the
 * way any other turn is: a call, the reading it wrote, and the sentence it answered with. Which unit is told is the
 * place's answer rather than the declaration's, because a link names a kind and the space is what stands units of it, and
 * the machine that acted is never told by its own act.
 *
 * A told machine that is already in a turn is not told: one machine runs one turn at a time, which is what its own busy
 * mark says, and a link that arrived under it would be two answers to one machine at once. The chain goes on after this
 * turn's own answer is out, in order, so what a reader sees arrive is the turn they said and then what it set off.
 */
async function told(
  room: Room,
  agent: Agent,
  text: string,
  chain: number,
  timer: number,
  written: Entry[] = [],
): Promise<void> {
  if (chain >= CHAIN) return;
  const device = room.devices[agent.id];
  if (!device) return;
  const tools = commandsFor(device, text).map((each) => each.tool);
  for (const tell of toldBy(device, tools)) {
    const targets = room.agents.filter(
      (each) => each.id !== agent.id && room.kinds[each.id] === tell.to && !room.busy.has(each.id),
    );
    for (const target of targets) {
      const thread = threadFor(room, target, tell.says, agent.id);
      // What told it is the reading this turn wrote, which is what makes one machine's act the next machine's cause.
      const from = written[written.length - 1]?.label;
      await runTurn(room, target, thread, tell.says, timer, chain + 1, from);
    }
  }
}

/**
 * The conversation a machine is told in: the newest one it already has, or one opened for this line.
 *
 * A link is not a request from a pilot, so there is no thread to hand it: a machine that has been talked to has a thread
 * and the space carries on in it, and one that has not is opened one by the room, named by the line it was told. The line
 * stands in the thread before the turn runs, so a reader who opens it sees who said it and what they were asked, and the
 * author is the machine that acted rather than the pilot, because nobody in this frame said it.
 */
function threadFor(room: Room, agent: Agent, line: string, author: string): Thread {
  const mine = [...room.threads.values()].filter((each) => each.summary.agent === agent.id);
  const thread =
    mine.at(-1) ??
    ({
      summary: {
        id: `t${room.threads.size + 1}`,
        agent: agent.id,
        title: line.slice(0, 40),
        message_count: 0,
        created_at: iso(room.clock),
        activity_at: iso(room.clock),
      },
      messages: [] as Message[],
    } satisfies Thread);
  const said: Message = {
    id: `${thread.summary.id}-user-${(room.seq += 1)}`,
    thread_id: thread.summary.id,
    role: 'user',
    content: line,
    author,
    at: iso(room.clock),
  };
  thread.messages.push(said);
  thread.summary.message_count = thread.messages.length;
  thread.summary.activity_at = said.at;
  room.threads.set(thread.summary.id, thread);
  say('threads', room.project, { threads: [...room.threads.values()].map((each) => each.summary) });
  return thread;
}

async function finish(
  room: Room,
  agent: Agent,
  thread: Thread,
  text: string,
  draft: Message[],
  timer: number,
  mark: number,
  chain = 0,
  intent: Entry = { kind: 'intent', at: room.clock },
): Promise<void> {
  const written = await noteWritten(room, agent, text, intent);
  draft.push({
    id: `${thread.summary.id}-${mark}-13`,
    thread_id: thread.summary.id,
    role: 'assistant',
    content: `The call was allowed, so I wrote it: ${written.length} facts under \`${agent.id}\`.`,
    at: iso(room.clock),
  });
  await sleep(timer);
  say('progress', room.project, { agent: agent.id, thread_id: thread.summary.id, messages: draft, done: true });
  thread.messages.push(...draft);
  thread.summary.message_count = thread.messages.length;
  say('threads', room.project, { threads: [...room.threads.values()].map((each) => each.summary) });
  await told(room, agent, text, chain, timer, written);
}

/** The turns a decision can resume, kept apart so a resolved call is not lost with the request that made it. */
const resumable = new Map<string, () => void>();

async function bytes(request: IncomingMessage, cap: number = Number.POSITIVE_INFINITY): Promise<Buffer> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of request) {
    const part = chunk as Buffer;
    size += part.length;
    // Refused while it is arriving and not after it has landed, because a cap that is checked at the end is a cap on what
    // this process has already been made to hold.
    if (size > cap) throw new Error(`the body is over ${cap} bytes`);
    chunks.push(part);
  }
  return Buffer.concat(chunks);
}

async function json(request: IncomingMessage): Promise<Record<string, unknown>> {
  const body = await bytes(request);
  if (!body.length) return {};
  return JSON.parse(body.toString('utf8')) as Record<string, unknown>;
}

/** How much of a file is read into the message the turn runs on, which is a budget for the whole line and not one each. */
const ATTACH_BUDGET = 4000;
/** How large an uploaded file may be, and how many a project's room keeps. The gateway has limits of its own; a mock needs
 * the two that keep a session that runs for hours from holding everything ever sent through it. */
const UPLOAD_CAP = 8 * 1024 * 1024;
const UPLOAD_KEEP = 64;

/**
 * The line a turn is given, with the files it carried read into it.
 *
 * Where this happens on the real stack is the gateway, because actus has no field for an attachment: the ids are read
 * there, a text attachment is fenced into the message, and one past the budget is named for the agent to open for itself.
 * The sim stands in for the gateway here for the same reason it stands in for it anywhere, so a window that sent a file
 * is answered about the file rather than about a line the file was dropped from.
 *
 * An id the room does not hold is passed over rather than refused: a file taken by a room this one replaced is not a line
 * that failed, and the words are what the pilot wrote either way.
 */
function carried(room: Room, text: string, ids: string[]): string {
  let out = text;
  let left = ATTACH_BUDGET;
  for (const id of ids) {
    const filed = room.attachments.get(id);
    if (!filed) continue;
    const body = filed.data.toString('utf8');
    // The name is what this fence is drawn with, so a break in it is flattened: a file named with a break in it would
    // otherwise forge a fence of its own and put words in the agent's mouth that no file was fenced with.
    const name = filed.name.replace(/[\r\n]+/g, ' ');
    // A replacement character is what a byte sequence that is not text comes out as, which is how a file is told from a
    // file of words without being asked what kind it is: the window has a type for it and the room does not.
    const words = !body.includes('\uFFFD');
    if (words && body.length <= left) {
      left -= body.length;
      out += `\n\n--- attached file: ${name} ---\n${body}\n`;
    } else {
      out += `\n[attached file ${name} is held by this room]\n`;
    }
  }
  return out;
}

function reply(response: ServerResponse, body: unknown, status = 200): void {
  // The sim answers one origin and it is the app's, which is a different host from this one whenever the
  // frame is served from localhost and the channel from the loopback address. A mock that refused its own
  // app would be a mock nobody could drive, so the allow is stated rather than earned.
  response.writeHead(status, {
    'content-type': 'application/json',
    'access-control-allow-origin': '*',
    'access-control-allow-headers': 'content-type',
    'access-control-allow-methods': 'GET, POST, OPTIONS',
  });
  response.end(JSON.stringify(body));
}

async function route(request: IncomingMessage, response: ServerResponse): Promise<void> {
  const url = new URL(request.url ?? '/', 'http://127.0.0.1');
  const path = url.pathname;

  // The board answers before a project is resolved: the request names none, and the board it would resolve one from is
  // the thing being asked for.
  if (path === '/v1/board') return reply(response, await document());

  // The project the room answers for: the one the request names, and the board's own opening project when it names
  // none. A project hard-coded here refused every board that did not carry it.
  const board = await document();
  const project = url.searchParams.get('project') ?? board.opens ?? board.projects[0]?.id ?? '';
  const room = await roomFor(project);
  // The room is resolved above, so a project the sim does not hold is refused there: this answers a project the room
  // was built for. What it reads is the same file the room's own turns are read from, so the record the window draws
  // and the run the room plays are one text.
  if (path === '/v1/record') {
    const { text } = await declared(project);
    return reply(response, { text });
  }
  if (path === '/v1/agents') return reply(response, room.agents.map((each) => ({ ...each, status: room.busy.has(each.id) ? 'busy' : 'ready' })));
  // What every entity is, as it is now: the place's declaration, the machine's commands, and where it stands. A client
  // reads one of these as an MCP resource and subscribes to the stream for the change that dates it.
  if (path === '/v1/entities') return reply(response, entitySnapshots(room));
  if (path === '/v1/threads') {
    const threads = [...room.threads.values()].map((each) => each.summary);
    return reply(response, threads);
  }
  if (path.startsWith('/v1/threads/')) {
    const thread = room.threads.get(path.slice('/v1/threads/'.length));
    if (!thread) return reply(response, { error: 'no such thread' }, 404);
    // The newest window by default and the one that was asked for otherwise, which is what a conversation read backwards
    // is: a log longer than a panel is answered a page at a time and says where in itself the page sits.
    const total = thread.messages.length;
    const limit = Math.max(1, Number(url.searchParams.get('limit') ?? THREAD_CAP) || THREAD_CAP);
    const asked = url.searchParams.get('from');
    const from =
      asked === null || asked === ''
        ? Math.max(0, total - limit)
        : Math.min(Math.max(0, Math.trunc(Number(asked)) || 0), Math.max(0, total - 1));
    return reply(response, { messages: thread.messages.slice(from, from + limit), from, total });
  }
  if (path === '/v1/pending') return reply(response, room.pending);
  if (path === '/v1/files') {
    const member = url.searchParams.get('member') ?? '';
    const at = url.searchParams.get('at') ?? '';
    const dir = url.searchParams.get('dir') ?? '';
    const max = Number(url.searchParams.get('max') ?? FILES_CAP);
    return reply(response, { files: await lower({ member, at, dir }, room, max), truncated: false });
  }
  // What a member can be asked, which is the machine the sim stands in for and not the place's declaration of it. A member
  // the sim has no machine for answers with nothing, which is the honest answer and the one the console exposes no control
  // for: the declaration says what a member is for, and this says what a line to it would run.
  if (path === '/v1/asks') {
    const member = url.searchParams.get('member') ?? '';
    const device = room.devices[member];
    return reply(response, device ? askedBy(device) : []);
  }
  // Every tool the space stands, in the shape a model calls and a person can read. It is the same list the console's own
  // reader is built from, which is what keeps a model and a line from being two answers about what a machine can do.
  if (path === '/v1/tools') return reply(response, catalogueOf(planUnits(room)));

  if (request.method !== 'POST') return reply(response, { error: 'not found' }, 404);

  // The upload is the one request whose body is the thing itself rather than a record of it, so it is read as bytes here
  // and before the JSON the rest of the posts are read out of. The name is a query and not a field of the body for the same
  // reason: the body is the file, and there is no room in it for anything else.
  if (path === '/v1/attachments') {
    const name = url.searchParams.get('name') ?? 'file';
    let data: Buffer;
    try {
      data = await bytes(request, UPLOAD_CAP);
    } catch (error) {
      // Too large is the caller's answer and not this process's fault, so it is answered as what it is rather than left to
      // the catch above, which would say 500 about a file somebody chose.
      return reply(response, { error: error instanceof Error ? error.message : String(error) }, 413);
    }
    const id = `a${(room.seq += 1)}`;
    room.attachments.set(id, { name, bytes: data.length, data });
    // The newest few are kept and no more. This process is left running for hours while files are edited, and a file that
    // has already been read into a turn is not one anybody opens again: keeping every byte ever sent is a leak with no
    // reader on the other end of it.
    for (const old of room.attachments.keys()) {
      if (room.attachments.size <= UPLOAD_KEEP) break;
      room.attachments.delete(old);
    }
    return reply(response, { id, name, bytes: data.length });
  }

  const body = await json(request);

  // One tool call, run now. It is the same turn the console and the MCP server reach, once the planner has chosen it:
  // there is no conversation pacing and no second execution path, so a call is as fast as the machine's own command.
  if (path === '/v1/calls') {
    const unit = String(body.unit ?? '');
    const tool = String(body.tool ?? '');
    const given = (body.args && typeof body.args === 'object' ? body.args : {}) as Record<string, unknown>;
    const agent = room.agents.find((each) => each.id === unit);
    if (!agent) return reply(response, { error: 'no such unit' }, 404);
    if (room.busy.has(unit)) return reply(response, { error: 'the unit is in a turn' }, 409);
    const kept: Record<string, string> = {};
    for (const [key, value] of Object.entries(given)) {
      if (typeof value === 'string' || typeof value === 'number') kept[key] = String(value);
    }
    const line = markOf(tool, kept);
    const thread = threadFor(room, agent, line, String(body.caller ?? 'call'));
    const written = await runTurn(room, agent, thread, line, 0);
    return reply(response, {
      thread_id: thread.summary.id,
      written: written.map((entry) => ({
        kind: entry.kind,
        origin: entry.origin,
        label: entry.label,
        content: entry.content ?? null,
      })),
      pending: room.pending.filter((call) => call.agent === unit),
    });
  }

  if (path === '/v1/notes') {
    const agent = String(body.agent ?? project);
    const text = String(body.message ?? '');
    const id = String(body.thread_id ?? `n${room.threads.size + 1}`);
    const thread = room.threads.get(id) ?? {
      summary: { id, agent, title: text.slice(0, 40), message_count: 0, created_at: iso(room.clock), activity_at: iso(room.clock) },
      messages: [] as Message[],
    };
    const note: Message = { id: `${id}-note-${(room.seq += 1)}`, thread_id: id, role: 'note', content: text, author: String(body.author ?? 'line-manager-1'), at: iso(room.clock) };
    thread.messages.push(note);
    thread.summary.message_count = thread.messages.length;
    thread.summary.activity_at = note.at;
    room.threads.set(id, thread);
    say('threads', project, { threads: [...room.threads.values()].map((each) => each.summary) });
    return reply(response, { thread_id: id, message_id: note.id });
  }

  if (path === '/v1/chat') {
    const agent = room.agents.find((each) => each.id === String(body.agent ?? project));
    if (!agent) return reply(response, { error: 'no such agent' }, 404);
    if (room.busy.has(agent.id)) return reply(response, { error: 'the agent is in a turn' }, 409);
    const text = String(body.message ?? '');
    const files = Array.isArray(body.attachments) ? body.attachments.map(String) : [];
    const id = String(body.thread_id ?? `t${room.threads.size + 1}`);
    const thread = room.threads.get(id) ?? {
      summary: { id, agent: agent.id, title: text.slice(0, 40), message_count: 0, created_at: iso(room.clock), activity_at: iso(room.clock) },
      messages: [] as Message[],
    };
    const said: Message = { id: `${id}-user-${(room.seq += 1)}`, thread_id: id, role: 'user', content: carried(room, text, files), at: iso(room.clock) };
    thread.messages.push(said);
    thread.summary.title = thread.summary.title ?? text.slice(0, 40);
    thread.summary.message_count = thread.messages.length;
    room.threads.set(id, thread);
    say('threads', project, { threads: [...room.threads.values()].map((each) => each.summary) });
    const timer = Number(body.timer ?? 260);
    // The turn runs after the answer, because a request that waited for a turn would be the blocking call
    // the real one deliberately is not.
    setTimeout(() => void runTurn(room, agent, thread, said.content, timer), 40);
    return reply(response, { thread_id: id, message_id: said.id });
  }

  if (path === '/v1/cancel') {
    const agent = String(body.agent ?? project);
    room.busy.delete(agent);
    say('agents', project, { agents: room.agents.map((each) => ({ ...each, status: 'ready' })) });
    return reply(response, { cancelled: true });
  }

  if (path === '/v1/resolve') {
    const id = String(body.tool_call_id ?? '');
    room.pending = room.pending.filter((call) => call.tool_call_id !== id);
    say('pending', project, { agent: String(body.agent ?? project), pending: room.pending });
    if (body.allow) resumable.get(id)?.();
    else {
      resumable.delete(id);
      const denied = room.pending.find((call) => call.tool_call_id === id);
      say('progress', project, { agent: denied?.agent ?? project, thread_id: denied?.platform_thread_id ?? '', messages: [
        toolCall(denied?.platform_thread_id ?? '', 14, 'write-record', 'fail', 'replace the bearing', 'the decision was to refuse', iso(room.clock)),
      ], done: true });
    }
    return reply(response, { resolved: true });
  }

  return reply(response, { error: 'not found' }, 404);
}

async function stream(socket: WebSocket, url: URL): Promise<void> {
  const project = url.searchParams.get('project') ?? 'drive';
  const pace = Number(url.searchParams.get('pace') ?? DEFAULT_PACE);
  const at = url.searchParams.get('at');
  const limit = at === null || at === '' ? null : Number(at);
  // A client that is already holding the history asks for the live tail and nothing else. Without this a subscription would
  // be told about every fact the run ever wrote as the socket opened, which is the opposite of an update.
  const live = url.searchParams.get('live') === '1';

  const room = await roomFor(project);
  const sent = live ? [] : limit === null ? room.log : room.log.slice(0, Math.max(0, limit));

  for (const [index, event] of sent.entries()) {
    if (socket.readyState !== socket.OPEN) return;
    socket.send(JSON.stringify(toWire(event, index)));
    if (limit === null && pace > 0) await sleep(pace);
  }

  // A frame asked for a count is a frame and closes. A live run does not: what a turn writes lands on this
  // socket, which is how a conversation puts a record in the space.
  if (limit !== null) {
    socket.close(1000, 'the frame is over');
    return;
  }
  const listeners = recordSockets.get(project) ?? new Set<WebSocket>();
  listeners.add(socket);
  recordSockets.set(project, listeners);
  socket.on('close', () => listeners.delete(socket));
}

const server = createServer((request, response) => {
  const url = new URL(request.url ?? '/', 'http://127.0.0.1');
  if (request.method === 'OPTIONS') {
    reply(response, { ok: true }, 204);
    return;
  }
  if (url.pathname.startsWith('/v1/')) {
    route(request, response).catch((error: unknown) => {
      reply(response, { error: error instanceof Error ? error.message : String(error) }, 500);
    });
    return;
  }
  response.writeHead(200, { 'content-type': 'text/plain' });
  response.end('the sim. records at /stream, the room at /chat, the channel at /v1/*\n');
});

const records = new WebSocketServer({ noServer: true });
const chat = new WebSocketServer({ noServer: true });

server.on('upgrade', (request, socket, head) => {
  const url = new URL(request.url ?? '/', 'http://127.0.0.1');
  if (url.pathname === '/stream') {
    records.handleUpgrade(request, socket, head, (each) => {
      stream(each, url).catch((error: unknown) => each.close(1011, error instanceof Error ? error.message : String(error)));
    });
    return;
  }
  if (url.pathname === '/chat') {
    chat.handleUpgrade(request, socket, head, async (each) => {
      const project = url.searchParams.get('project') ?? 'drive';
      const room = await roomFor(project);
      const listeners = roomSockets.get(project) ?? new Set<WebSocket>();
      listeners.add(each);
      roomSockets.set(project, listeners);
      each.send(JSON.stringify({ type: 'agents', agents: room.agents }));
      each.send(JSON.stringify({ type: 'threads', threads: [...room.threads.values()].map((entry) => entry.summary) }));
      each.send(JSON.stringify({ type: 'pending', agent: project, pending: room.pending }));
      each.on('close', () => listeners.delete(each));
    });
    return;
  }
  socket.destroy();
});

server.listen(PORT, '127.0.0.1', () => {
  process.stdout.write(`the sim is listening: records ws://127.0.0.1:${PORT}/stream, the room ws://127.0.0.1:${PORT}/chat, the channel http://127.0.0.1:${PORT}/v1/\n`);
});
