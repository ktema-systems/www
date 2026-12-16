// The SpiderPi Pro's own movement language, held against the robot's server.
//
// The seam is only worth anything if it is the robot's terms and not an approximation of them, so this holds the action
// table to the numbers the robot's `action_group_dict.py` carries, the requests to the positional parameters
// `rpc_server.py` reads, and the dead reckoning to the two quirks that source states: a `Move` of one cycle is a stop,
// and `RunAction` takes `times` and then runs the group once. A rehearsal that smoothed those over would move a distance
// the robot does not travel, which is the one failure this module exists to prevent.

import { expect, test } from 'vitest';
import type { Place } from '@ssccsorg/skene-kernel';
import {
  DEFAULT_STRIDE,
  SPIDER_ACTIONS,
  actionOf,
  motionNamed,
  poseAfter,
  unitPerMm,
  type MotionOrder,
  type Pose,
} from '../projects/spiderwing/tools/spiderpi';

/** A pose is dead reckoned, so its numbers are held to their value rather than to the last bit. */
function expectPose(got: Pose, want: Pose): void {
  expect(got.x).toBeCloseTo(want.x, 9);
  expect(got.y).toBeCloseTo(want.y, 9);
  expect(got.heading).toBeCloseTo(want.heading, 9);
}

test('the action table is the robot own, by number and by name', () => {
  expect(SPIDER_ACTIONS).toHaveLength(24);
  expect(actionOf('1')).toEqual(SPIDER_ACTIONS[1]);
  expect(actionOf('go_forward_middle')).toEqual(actionOf('14'));
  expect(actionOf('turn_right_high')).toEqual({
    id: '22',
    name: 'turn_right_high',
    label: 'turn right, high',
    forward: 0,
    side: 0,
    turn: -15,
  });
  expect(actionOf('left_move')?.side).toBe(50);
  expect(actionOf('go_forward_and_grip')?.forward).toBe(50);
  // An action the table does not hold is nothing rather than a guess at a nearby one.
  expect(actionOf('moonwalk')).toBeNull();
  expect(actionOf('23')).toBeNull();
});

test('a declared order is read in the robot terms, and one the robot cannot carry is refused where it is declared', () => {
  expect(motionNamed({ call: 'RunAction', action: '14', times: 1 }, 'wheel', 'drive')).toEqual({
    call: 'RunAction',
    action: '14',
    times: 1,
  });
  expect(motionNamed({ call: 'StopActionGroup' }, 'wheel', 'stop')).toEqual({ call: 'StopActionGroup' });
  expect(motionNamed(undefined, 'wheel', 'read')).toBeUndefined();
  expect(() => motionNamed('Move', 'wheel', 'drive')).toThrow(/is not an order/);
  expect(() => motionNamed({ call: 'Fly' }, 'wheel', 'drive')).toThrow(/not a method the robot holds: Fly/);
  expect(() => motionNamed({ call: 'RunAction', action: 'moonwalk', times: 1 }, 'wheel', 'drive')).toThrow(
    /names an action the robot does not hold/,
  );
  // The robot's RunAction accepts `times` and then runs the group once, so a repetition is a promise it breaks.
  expect(() => motionNamed({ call: 'RunAction', action: 'go_forward_middle', times: 3 }, 'wheel', 'drive')).toThrow(
    /ignores/,
  );
  // The robot's Move treats one cycle as a stop and never moves, so a one-cycle step is refused rather than rehearsed.
  expect(() =>
    motionNamed({ call: 'Move', mode: 2, direction: 0, rotation: 0, speed: 80, cycles: 1 }, 'wheel', 'drive'),
  ).toThrow(/treats as a stop/);
  expect(() => motionNamed({ call: 'Move', mode: 2, direction: 0, rotation: 0, speed: 80 }, 'wheel', 'drive')).toThrow(
    /not a Move order/,
  );
});

test('a millimetre is worth the place own units, and a place with no geography keeps the rehearsal scale', () => {
  const yard: Place = {
    view: [0, 0, 520, 176],
    geo: { bounds: [-114.99964, 35.78215, -114.99364, 35.78665] },
  };
  const [across, up] = unitPerMm(yard);
  // The array is about 542 m across and 497 m up, which is what its own box says at this latitude.
  expect(across).toBeCloseTo(0.0009597, 6);
  expect(up).toBeCloseTo(0.0003538, 6);
  // A place that declares no geography is a plain plane at the rehearsal's one unit per metre, and says so by scale.
  expect(unitPerMm({ view: [0, 0, 10, 10] })).toEqual([1 / 1000, 1 / 1000]);
  expect(DEFAULT_STRIDE).toBe(50);
});

test('a Move walks where the unit faces and a turn changes where that is', () => {
  const profile = { unitPerMm: [0.01, 0.01] as [number, number], stride: 50 };
  const east = { x: 10, y: 20, heading: 0 };
  expectPose(poseAfter(east, { call: 'Move', mode: 2, direction: 0, rotation: 0, speed: 80, cycles: 8 }, profile), {
    x: 14,
    y: 20,
    heading: 0,
  });
  // The place's y grows downward, so a forward step at a northward heading is a negative y.
  expectPose(
    poseAfter({ ...east, heading: 90 }, { call: 'Move', mode: 2, direction: 0, rotation: 0, speed: 80, cycles: 8 }, profile),
    { x: 10, y: 16, heading: 90 },
  );
  expect(
    poseAfter(east, { call: 'Move', mode: 2, direction: 90, rotation: 45, speed: 80, cycles: 8 }, profile).heading,
  ).toBe(45);
  // Speed is the robot's cycle timing and not its travel, so it does not enter the pose.
  expectPose(poseAfter(east, { call: 'Move', mode: 2, direction: 0, rotation: 0, speed: 20, cycles: 8 }, profile), {
    x: 14,
    y: 20,
    heading: 0,
  });
});

test('a RunAction is one nominal run of its group, and speed does not change how far it goes', () => {
  const profile = { unitPerMm: [0.01, 0.01] as [number, number], stride: 50 };
  const east = { x: 0, y: 0, heading: 0 };
  // `times` is carried for the server's own signature and then ignored by it: one declaration, one run.
  const forward: MotionOrder = { call: 'RunAction', action: 'go_forward_middle', times: 5 };
  expectPose(poseAfter(east, forward, profile), { x: 0.5, y: 0, heading: 0 });
  expectPose(poseAfter({ ...east, heading: 90 }, { call: 'RunAction', action: '14', times: 1 }, profile), {
    x: 0,
    y: -0.5,
    heading: 90,
  });
  // A left step at an eastward heading is a northward one, which is a negative y.
  expectPose(poseAfter(east, { call: 'RunAction', action: 'left_move', times: 1 }, profile), {
    x: 0,
    y: -0.5,
    heading: 0,
  });
  expectPose(poseAfter(east, { call: 'RunAction', action: 'turn_left_middle', times: 1 }, profile), {
    x: 0,
    y: 0,
    heading: 15,
  });
  // A group that stands still and a posture order leave the pose where it was.
  expectPose(poseAfter(east, { call: 'RunAction', action: 'wave', times: 1 }, profile), east);
  expectPose(poseAfter(east, { call: 'Stand', height: 100, mode: 2, time: 800 }, profile), east);
  expectPose(poseAfter(east, { call: 'StopActionGroup' }, profile), east);
});
