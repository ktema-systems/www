// The game's own round: a unit's surface and the run it makes are one vocabulary.
//
// A project declares the machines it stands (sims): what each kind is made of, and what it can be asked. The run declares
// the readings it makes, each under the part it happened at. The two are one vocabulary read twice, and the ways they can
// come apart are all silent. A command acting on a part the project's own record never names is work that runs, grows the
// record, and leaves its reading where nothing in the space says a reading stands. A place that lets a unit be asked for
// something its machine has no command for is a surface promising work the machine cannot do. And a machine declared for a
// kind the place does not stand as an agent is a surface nothing can reach, because a turn is said to the members work can
// be given and a member that only reads and emits is not one of them: the commands are dead the day they are declared. So
// the workflow is held here, which is what makes a project's virtual command surface a claim about itself rather than a
// fixture beside it.
//
// It is asked of every project that stands a machine of its own, so a second game is held by the same three claims, and a
// project that declares no machines is left alone: its units answer with the generic reading, which is what a space with
// no machine vocabulary is.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';
import { memberOf, propertiesOf } from '@ssccsorg/skene-frame/lib/kinds';
import { parseScenario } from '@ssccsorg/skene-kernel';
import type { Property } from '@ssccsorg/skene-kernel';
import { commandsFor, deviceOf, toldBy, vocabularyOf, type Device } from '../tools/sim-devices';

const here = (path: string) => fileURLToPath(new URL(path, import.meta.url));

interface Unit {
  icon?: string;
  abilities?: string[];
}
interface Bundle {
  id: string;
  resources: { kind: string; at: unknown }[];
}

const board = JSON.parse(readFileSync(here('../projects.json'), 'utf8')) as { projects: Bundle[] };

/** Every project that declares machines of its own, with the run its declarations are held against. */
const standing = board.projects.flatMap((project) => {
  const sims = project.resources.find((resource) => resource.kind === 'sims')?.at;
  const kinds = project.resources.find((resource) => resource.kind === 'kinds')?.at as
    | Record<string, Property[]>
    | undefined;
  const place = project.resources.find((resource) => resource.kind === 'place')?.at as
    | { units?: Record<string, Unit> }
    | undefined;
  const record = project.resources.find((resource) => resource.kind === 'record')?.at as string | undefined;
  if (!sims || !place?.units || !record) return [];
  return [
    {
      id: project.id,
      devices: vocabularyOf(sims) as Record<string, Device>,
      kinds,
      units: place.units,
      run: parseScenario(readFileSync(`${here('../')}${record}`, 'utf8')).events,
    },
  ];
});

/** The units a project stands of one kind, named, which is what a declared device is held against. */
const ofKind = (units: Record<string, Unit>, kind: string): [string, Unit][] =>
  Object.entries(units).filter(([, unit]) => (unit.icon ?? '') === kind);

test('a project stands machines of its own, which is what the claims below are held against', () => {
  expect(standing.length, 'a bundle declares its own machine vocabulary').toBeGreaterThan(0);
});

test('every declared machine is one the space can reach', () => {
  for (const project of standing) {
    // The kinds the space itself tells, which is how a machine no pilot may give work to is reached: an entity is a thing
    // that reads and emits, and what it reads is what the machines around it say.
    const told = new Set(Object.values(project.devices).flatMap((device) => device.tells.map((tell) => tell.to)));
    for (const kind of Object.keys(project.devices)) {
      const units = ofKind(project.units, kind);
      expect(units.length, `${project.id}: the declared machine ${kind} stands a unit`).toBeGreaterThan(0);
      const byPilot = units.every(([, unit]) => memberOf(propertiesOf(project.kinds, unit.icon)) === 'agent');
      expect(
        byPilot || told.has(kind),
        `${project.id}: ${kind} is asked by a pilot or told by the space, and never declared for nothing`,
      ).toBe(true);
    }
  }
});

test('a turn to the yard is one chain, hop by hop, or the declaration is not a workflow', () => {
  const game = standing.find((each) => each.id === 'game');
  expect(game, 'the yard declares machines of its own').toBeDefined();
  if (!game) return;
  const runs = (kind: string, line: string) => commandsFor(game.devices[kind] as Device, line).map((each) => each.tool);
  const goesOn = (kind: string, tools: string[]) =>
    toldBy(game.devices[kind] as Device, tools).map((tell) => [tell.to, runs(tell.to, tell.says)] as const);

  // The rover drives, the gate reads the tag it brought, the board writes the score the gate called, and the camera takes
  // the frame the board keeps the round on: three hops, which is the length the room bounds a chain to.
  expect(runs('wheel', 'drive the hub and take the line')).toEqual(['wheel-drive']);
  expect(goesOn('wheel', ['wheel-drive'])).toEqual([['station', ['tag-read']]]);
  expect(goesOn('station', ['tag-read'])).toEqual([['console', ['score-write']]]);
  expect(goesOn('console', ['score-write'])).toEqual([['camera', ['frame-capture']]]);
  expect(goesOn('camera', ['frame-capture']), 'the frame is where the round ends').toEqual([]);

  // The hexapod walks and sounds the yard in one turn, and the space answers what the walking answered.
  expect(runs('spider', 'walk the round and read the range')).toEqual(['gait-run', 'sonar-read']);
  expect(goesOn('spider', ['gait-run', 'sonar-read'])).toEqual([['camera', ['frame-capture']]]);
  expect(runs('drone', 'map the yard')).toEqual(['yard-map']);
  expect(goesOn('drone', ['yard-map'])).toEqual([['console', ['score-write']]]);
});

test('every command acts where the project own run says the reading stands', () => {
  for (const project of standing) {
    for (const [id, unit] of Object.entries(project.units)) {
      const device = project.devices[unit.icon ?? ''];
      if (!device) continue;
      // The parts this unit's own readings stand at, which is what its commands have to land on: a reading is written
      // under the part it happened at, so a command whose part is not one of these writes where the run has nothing.
      const parts = project.run
        .map((event) => event.origin ?? '')
        .filter((origin) => origin.startsWith(`${id}/`))
        .map((origin) => origin.split('/')[1]);
      expect(parts.length, `${project.id}: ${id} writes readings of its own`).toBeGreaterThan(0);
      for (const command of device.commands) {
        expect(parts, `${project.id}: ${command.tool} acts on ${id}/${command.part}`).toContain(command.part);
      }
    }
  }
});

test('what a place lets a unit be asked is what its machine answers', () => {
  for (const project of standing) {
    for (const [id, unit] of Object.entries(project.units)) {
      const device = project.devices[unit.icon ?? ''];
      if (!device) continue;
      expect(
        [...(unit.abilities ?? [])].sort(),
        `${project.id}: the abilities of ${id} are the commands of ${unit.icon}`,
      ).toEqual(device.commands.map((command) => command.tool).sort());
    }
  }
});

// The same claim for the members the sim's own devices stand in for, which the standing above does not reach: it is built
// only from the projects that declare a vocabulary of their own, so a unit whose machine is the sim's was held by nothing.
// That is where the two surfaces drifted: a spider's place declared eleven names and the sim's machine answered fifteen, and
// the list of members drew the eleven while the row of controls under it drew the fifteen.
//
// The two claims together cover the kinds a machine answers for. Neither reaches a unit no machine stands behind: a servo
// drive's place declares three names that nothing runs, which is a declaration this suite does not refuse and the drawing
// no longer shows, so the two sides cannot drift about it in the frame.
test('a place that stands a member the sim has a machine for declares that machine own commands', () => {
  let held = 0;
  for (const project of board.projects) {
    const sims = vocabularyOf(project.resources.find((resource) => resource.kind === 'sims')?.at);
    const place = project.resources.find((resource) => resource.kind === 'place')?.at as
      | { units?: Record<string, Unit> }
      | undefined;
    for (const [id, unit] of Object.entries(place?.units ?? {})) {
      // The project's own vocabulary is read first and the sim's own stands behind it, which is the order the room
      // answers in, so the two are held to one reading rather than to a second table kept beside the first.
      const device = sims[unit.icon ?? ''] ?? deviceOf(unit.icon);
      if (!device) continue;
      held += 1;
      expect(
        [...(unit.abilities ?? [])].sort(),
        `${project.id}: the abilities of ${id} are the commands of ${unit.icon}`,
      ).toEqual(device.commands.map((command) => command.tool).sort());
    }
  }
  expect(held, 'a project stands a member the sim has a machine for').toBeGreaterThan(0);
});
