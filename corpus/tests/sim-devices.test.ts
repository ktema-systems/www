// The sim's devices: what a machine the sim stands in for is made of, and what it can be asked.
//
// This is the sim's half of the entity seam. The app holds atoms and glyphs and no device vocabulary at all, so
// everything a hexapod is lives here, and these tests are what keep it a declaration rather than a habit: a command
// that names a part the device does not hold is a reading that would land nowhere, and it is asserted against the
// device's own tree rather than against a list kept beside it.

import { expect, test } from 'vitest';
import { DEVICES, commandsFor, deviceOf, moving, partsUnder, runsFor, sourceOf, vocabularyOf } from '../tools/sim-devices';

const SPIDER = deviceOf('spider') as NonNullable<ReturnType<typeof deviceOf>>;

/** Every part of a tree, named, so a command's part can be held against it. */
function everyPart(parts: { name: string; holds?: unknown[] }[]): string[] {
  return parts.flatMap((part) => [part.name, ...everyPart((part.holds ?? []) as never)]);
}

test('a kind of device the sim stands in for answers, and one it does not is null', () => {
  expect(deviceOf('spider')).not.toBeNull();
  expect(deviceOf('machine'), 'a servo drive is not a device the sim models').toBeNull();
  expect(deviceOf(undefined)).toBeNull();
  // Every machine the sim itself stands answers a command called `move`, which is the one name a line or a model can
  // rely on. A project's own machines are held to their own vocabulary by the round's tests.
  for (const kind of ['spider', 'arm']) {
    expect(deviceOf(kind)?.commands.some((each) => each.tool === 'move'), `${kind} answers move`).toBe(true);
  }
  expect(deviceOf('wheel'), 'a kind a project declares is not a kind the sim answers for').toBeNull();
});

test('a device holds its own parts, and the path names them', () => {
  expect(partsUnder(SPIDER, '').map((each) => each.name)).toEqual(['arm', 'legs', 'sonar', 'vision', 'body']);
  expect(partsUnder(SPIDER, 'legs').map((each) => each.name)).toEqual([
    'leg-1',
    'leg-2',
    'leg-3',
    'leg-4',
    'leg-5',
    'leg-6',
  ]);
  expect(partsUnder(SPIDER, 'legs/leg-3').map((each) => each.name)).toEqual(['hip', 'knee', 'foot']);
  expect(partsUnder(SPIDER, 'arm').map((each) => each.name)).toEqual(['base', 'shoulder', 'elbow', 'wrist', 'gripper']);
  // The chassis' own devices are the robot's second kind of part: what it speaks with rather than what it walks on.
  expect(partsUnder(SPIDER, 'body').map((each) => each.name)).toEqual(['matrix', 'speaker', 'microphone', 'gesture']);
});

test('a line a press composes names the device own command, mark and all', () => {
  // What the frame composes for a member that cannot be given work is the same line it composes for one that can: the
  // member's own ability under the command mark. The mark is the promise that the line is run where the work is, and the
  // sim holds it to the same reading, so a press on a camera's abilities is a command the camera answers rather than a
  // line that happens to contain a word the device knows.
  const camera = vocabularyOf({
    camera: {
      parts: ['frame'],
      commands: [{ tool: 'frame-capture', label: 'take a frame', words: ['frame', 'picture', 'capture'], part: 'frame' }],
    },
  })['camera'];
  expect(commandsFor(camera, ':frame-capture').map((each) => each.tool)).toEqual(['frame-capture']);
});

test('a declared command carries the robot order it moves by, and the stride the rehearsal reads', () => {
  const declared = vocabularyOf({
    rover: {
      parts: { wheel: ['hub'] },
      stride: 50,
      commands: [
        {
          tool: 'drive',
          label: 'drive',
          words: ['drive'],
          part: 'wheel',
          motion: { call: 'RunAction', action: 'go_forward_middle', times: 1 },
        },
      ],
    },
  });
  expect(declared.rover.stride).toBe(50);
  expect(declared.rover.commands[0].motion).toEqual({ call: 'RunAction', action: 'go_forward_middle', times: 1 });
});

test('an order or a stride the robot cannot carry is refused where the declaration is read', () => {
  const rover = (at: object): unknown => ({ rover: { parts: ['wheel'], commands: [{ tool: 'drive', label: 'drive', words: [], part: 'wheel', ...at }] } });
  expect(() => vocabularyOf(rover({ motion: { call: 'RunAction', action: 'go_forward_middle', times: 2 } }))).toThrow(
    /ignores/,
  );
  expect(() => vocabularyOf({ rover: { parts: ['wheel'], stride: 0 } })).toThrow(/positive length/);
});

test('a part that holds nothing is listed as a part and not as something to open', () => {
  const gripper = partsUnder(SPIDER, 'arm').find((each) => each.name === 'gripper');
  expect(gripper?.dir, 'a joint is not a folder').toBe(false);
  expect(partsUnder(SPIDER, 'arm/gripper'), 'and it holds nothing').toEqual([]);
  expect(partsUnder(SPIDER, 'legs').every((each) => each.dir), 'a leg is').toBe(true);
});

test('a path the device does not hold is refused rather than answered with nothing', () => {
  expect(() => partsUnder(SPIDER, 'tail')).toThrow(/no part at tail/);
  expect(() => partsUnder(SPIDER, 'legs/leg-9')).toThrow(/no part/);
});

test('a line runs the commands whose words it names, in the device own order', () => {
  expect(commandsFor(SPIDER, 'walk the aisle and read the tags').map((each) => each.tool)).toEqual(['move', 'read-tag']);
  expect(commandsFor(SPIDER, 'pick up the blue block').map((each) => each.tool)).toEqual(['arm-move', 'detect-color']);
  expect(commandsFor(SPIDER, 'hello there'), 'a line that names nothing runs nothing').toEqual([]);
});

test('every command acts on a part the device actually holds', () => {
  for (const [name, device] of Object.entries(DEVICES)) {
    const held = new Set(everyPart(device.parts));
    for (const command of device.commands) {
      expect(held.has(command.part), `${name}: ${command.tool} acts on ${command.part}`).toBe(true);
    }
  }
});

test('a mark names one command, even when another command shares one of its words', () => {
  const rover = vocabularyOf({
    rover: {
      parts: ['wheel'],
      commands: [
        { tool: 'wheel-drive', label: 'drive the hub', words: ['run', 'drive'], part: 'wheel' },
        { tool: 'lane-run', label: 'drive the lane', words: ['lane'], part: 'wheel' },
      ],
    },
  }).rover;
  expect(commandsFor(rover, ':lane-run').map((each) => each.tool)).toEqual(['lane-run']);
  expect(commandsFor(rover, ':wheel-drive').map((each) => each.tool)).toEqual(['wheel-drive']);
  // A human line is still read by words, and a line that names both is both commands: the mark is the one exact form.
  expect(commandsFor(rover, 'run the lane').map((each) => each.tool)).toEqual(['wheel-drive', 'lane-run']);
});

test('a mark carries the arguments the line gave the command', () => {
  const wheel = vocabularyOf({
    wheel: {
      parts: ['wheel'],
      commands: [
        { tool: 'move', label: 'drive', words: ['move'], part: 'wheel', moves: [40, 0] },
        { tool: 'read-battery', label: 'read the pack', words: ['battery'], part: 'wheel' },
      ],
    },
  }).wheel;
  const [run] = runsFor(wheel, ':move to=gate-1');
  expect(run.command.tool).toBe('move');
  expect(run.args).toEqual({ to: 'gate-1' });
  // A command that is not moving ignores the arguments, which is what keeps a reading from being read as a destination.
  const [read] = runsFor(wheel, ':read-battery to=gate-1');
  expect(read.args).toEqual({ to: 'gate-1' });
  expect(moving(read.command)).toBe(false);
  expect(moving(run.command)).toBe(true);
  // A line said to one machine cannot resolve another unit's name, so it takes the compass point it can read itself.
  expect(runsFor(wheel, 'move north')[0].args).toEqual({ dx: '0', dy: '-40' });
  // A mention is syntax and not part of a name, and a destination the line spells is read even without a mark.
  const [aimed] = runsFor(wheel, '@wheel-1 @move to @gate-1');
  expect(aimed.command.tool).toBe('move');
  expect(aimed.args).toEqual({ to: 'gate-1' });
});

test('a member the sim stands in for answers as its own parts, and one it does not is refused', () => {
  const devices = { spiderpi: SPIDER };

  // The member the sim stands in for answers as its own parts, whatever the place points its elements at.
  expect(sourceOf('spiderpi', 'spiderpi', devices)).toBe('device');
  expect(sourceOf('spiderpi', 'somewhere/else', devices)).toBe('device');
  // A member the place points at a folder is read from the host's tree, which is where a project of folders lives.
  expect(sourceOf('delta-cockpit', 'kletos/apps/delta', devices)).toBe('tree');
  // A member that is neither is refused rather than answered from a directory that happens to share its name, or from a
  // path that is not there: a plausible answer to a question nobody asked is worse than a refusal.
  expect(sourceOf('servo-drive-1', 'servo-drive-1', devices)).toBe('refuse');
  expect(sourceOf('servo-drive-1', '', devices)).toBe('refuse');
});

test('a project declares its own machines, and the sim answers for them', () => {
  // The vocabulary is the project's, so a space can stand machines the sim was never written for and the number of them
  // is the project's own. Both forms of a part are read: a flat list of names, and a map for one that holds more.
  const declared = vocabularyOf({
    rover: {
      parts: { hub: ['motor', 'bearing'], shell: ['panel'] },
      commands: [{ tool: 'hub-turn', label: 'turn the hub', words: ['turn', 'drive'], part: 'hub' }],
    },
  });
  const rover = declared.rover as NonNullable<ReturnType<typeof deviceOf>>;
  expect(partsUnder(rover, '').map((each) => each.name)).toEqual(['hub', 'shell']);
  expect(partsUnder(rover, 'hub').map((each) => each.name)).toEqual(['motor', 'bearing']);
  expect(partsUnder(rover, 'shell').map((each) => each.name)).toEqual(['panel']);
  expect(commandsFor(rover, 'drive it to the gate').map((each) => each.tool)).toEqual(['hub-turn']);
});

test('a declared command that acts on no part is refused, and a project that declares nothing gets nothing', () => {
  expect(vocabularyOf(undefined), 'a project that declares no machines declares no machines').toEqual({});
  expect(() =>
    vocabularyOf({ rover: { parts: ['hub'], commands: [{ tool: 'x', label: 'x', words: [], part: 'tyre' }] } }),
  ).toThrow(/does not hold/);
  expect(() => vocabularyOf({ rover: { parts: ['hub'], commands: [{ tool: 'x' }] } })).toThrow(/not a tool/);
  expect(() => vocabularyOf({ rover: { parts: 'hub' } })).toThrow(/list of names or a map/);
  expect(() => vocabularyOf(['rover'])).toThrow(/map of names/);
});
