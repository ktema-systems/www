// The SpiderPi Pro's movement language, as the space states it, and the pose an order leaves.
//
// The names are the robot's own: `Move`, `Stand`, `RunAction`, `StopActionGroup`, and the arm's `SetArmCoord` and
// `SetArmReset`. `RunAction` takes an action group by name from the vendor's `action_group_dict.py`: the gaits, the
// turns, the side steps, and the expressive groups. It is the vocabulary a line in the space may ask for, so the sim
// keeps it whether or not a robot is present.
//
// The sim is the robot while there is none, so it keeps a pose the orders move. What it does not claim is the robot's
// exact travelled distance: an action group is a servo sequence, and its displacement is the rehearsal's reading
// (`Nominal`) until an odometry or AprilTag source replaces it.
//
// There is no client here. What reaches a robot is `klet device control`, which is the one writer to a device and the
// one place that device's protocol is named; a demo server inside the app is a fixture of the space and not a driver.

import type { Place } from '@ssccsorg/skene-kernel';

/** What one gait cycle is taken to travel, in millimetres, when a device declares no stride of its own. */
export const DEFAULT_STRIDE = 50;

/** One action group of the robot, by the number and name the RPC server knows it by. */
export interface SpiderAction {
  /** The number `RunAction` accepts, which is the key in `action_group_dict.py`. */
  id: string;
  /** The name the same table gives it, which `RunAction` also accepts. */
  name: string;
  /** What it does in words, for a panel or a refusal. */
  label: string;
  /** Millimetres forward per run, negative backward. */
  forward: number;
  /** Millimetres to the robot's left per run, negative to the right. */
  side: number;
  /** Degrees counter-clockwise per run, negative clockwise. */
  turn: number;
}

/**
 * The action groups the sim knows, transcribed from the robot's `action_group_dict.py`.
 *
 * The expressive groups (attack, twist, wave, kick) are in the table because a line may name them and the robot accepts
 * them; they move the body nowhere, which is what the zeros say.
 */
export const SPIDER_ACTIONS: SpiderAction[] = [
  { id: '0', name: 'stand_low', label: 'stand, low', forward: 0, side: 0, turn: 0 },
  { id: '1', name: 'go_forward_low', label: 'go forward, low', forward: 50, side: 0, turn: 0 },
  { id: '2', name: 'back_low', label: 'go back, low', forward: -50, side: 0, turn: 0 },
  { id: '3', name: 'turn_left_low', label: 'turn left, low', forward: 0, side: 0, turn: 15 },
  { id: '4', name: 'turn_right_low', label: 'turn right, low', forward: 0, side: 0, turn: -15 },
  { id: '5', name: 'left_move', label: 'step left', forward: 0, side: 50, turn: 0 },
  { id: '6', name: 'right_move', label: 'step right', forward: 0, side: -50, turn: 0 },
  { id: '7', name: 'forward_flutter', label: 'flutter forward', forward: 50, side: 0, turn: 0 },
  { id: '8', name: 'back_flutter', label: 'flutter back', forward: -50, side: 0, turn: 0 },
  { id: '9', name: 'attack', label: 'attack', forward: 0, side: 0, turn: 0 },
  { id: '10', name: 'twist', label: 'twist', forward: 0, side: 0, turn: 0 },
  { id: '11', name: 'wave', label: 'wave', forward: 0, side: 0, turn: 0 },
  { id: '12', name: 'kick', label: 'kick', forward: 0, side: 0, turn: 0 },
  { id: '13', name: 'stand_middle', label: 'stand, middle', forward: 0, side: 0, turn: 0 },
  { id: '14', name: 'go_forward_middle', label: 'go forward, middle', forward: 50, side: 0, turn: 0 },
  { id: '15', name: 'back_middle', label: 'go back, middle', forward: -50, side: 0, turn: 0 },
  { id: '16', name: 'turn_left_middle', label: 'turn left, middle', forward: 0, side: 0, turn: 15 },
  { id: '17', name: 'turn_right_middle', label: 'turn right, middle', forward: 0, side: 0, turn: -15 },
  { id: '18', name: 'stand_high', label: 'stand, high', forward: 0, side: 0, turn: 0 },
  { id: '19', name: 'go_forward_high', label: 'go forward, high', forward: 50, side: 0, turn: 0 },
  { id: '20', name: 'back_high', label: 'go back, high', forward: -50, side: 0, turn: 0 },
  { id: '21', name: 'turn_left_high', label: 'turn left, high', forward: 0, side: 0, turn: 15 },
  { id: '22', name: 'turn_right_high', label: 'turn right, high', forward: 0, side: 0, turn: -15 },
  { id: '35', name: 'go_forward_and_grip', label: 'go forward and grip', forward: 50, side: 0, turn: 0 },
];

/** The action a number or a name refers to, or null for one this table does not hold. */
export function actionOf(idOrName: string): SpiderAction | null {
  return SPIDER_ACTIONS.find((action) => action.id === idOrName || action.name === idOrName) ?? null;
}

/**
 * One order in the robot's own terms, which is what both the sim and the RPC client carry.
 *
 * `Move`'s fifth parameter is `times` in `rpc_server.py`, but it is a count of gait cycles and not a repetition, so it is
 * named `cycles` here. `RunAction` keeps `times` because the method takes it, even though this server does not repeat the
 * group: see `poseAfter`.
 */
export type MotionOrder =
  | { call: 'Move'; mode: 1 | 2; direction: number; rotation: number; speed: number; cycles: number }
  | { call: 'Stand'; height: number; mode: 1 | 2; time: number }
  | { call: 'RunAction'; action: string; times: number }
  | { call: 'StopActionGroup' }
  | { call: 'SetArmCoord'; x: number; y: number; z: number }
  | { call: 'SetArmReset' };


/**
 * The order a project's declaration names, refused where it is read.
 *
 * A declaration is the project's own, so a malformed one is refused by name at the seam rather than run as a no-op: a
 * command that promises a movement and writes no position is the failure this whole module exists to make visible.
 */
export function motionNamed(at: unknown, device: string, tool: string): MotionOrder | undefined {
  if (at === undefined || at === null) return undefined;
  if (typeof at !== 'object' || Array.isArray(at)) {
    throw new Error(`the motion of ${device}/${tool} is not an order`);
  }
  const order = at as Record<string, unknown>;
  const call = order.call;
  const finite = (value: unknown): boolean => typeof value === 'number' && Number.isFinite(value);
  switch (call) {
    case 'Move':
      if (![1, 2].includes(Number(order.mode)) || ![order.direction, order.rotation, order.speed, order.cycles].every(finite)) {
        throw new Error(`the motion of ${device}/${tool} is not a Move order`);
      }
      // The server treats a `Move` of one cycle as a stop and does not move at all (`rpc_server.py`), so a declaration
      // that asks for a step of one cycle is a movement the robot cannot make. Refusing it here keeps the promise loud.
      if (Number(order.cycles) < 2) {
        throw new Error(`the motion of ${device}/${tool} asks a Move for fewer than two cycles, which the robot treats as a stop`);
      }
      return {
        call: 'Move',
        mode: Number(order.mode) as 1 | 2,
        direction: Number(order.direction),
        rotation: Number(order.rotation),
        speed: Number(order.speed),
        cycles: Number(order.cycles),
      };
    case 'Stand':
      if (![1, 2].includes(Number(order.mode)) || ![order.height, order.time].every(finite)) {
        throw new Error(`the motion of ${device}/${tool} is not a Stand order`);
      }
      return {
        call: 'Stand',
        height: Number(order.height),
        mode: Number(order.mode) as 1 | 2,
        time: Number(order.time),
      };
    case 'RunAction':
      if (typeof order.action !== 'string' || !actionOf(order.action) || !finite(order.times)) {
        throw new Error(`the motion of ${device}/${tool} names an action the robot does not hold`);
      }
      // `RunAction` takes `times` and then runs the group once (`rpc_server.py` never passes it on), so a declaration
      // that asks for a repetition is refused rather than rehearsed as a distance the robot will not travel.
      if (Number(order.times) !== 1) {
        throw new Error(`the motion of ${device}/${tool} repeats an action group, which this robot's RunAction ignores`);
      }
      return { call: 'RunAction', action: order.action, times: Number(order.times) };
    case 'StopActionGroup':
      return { call: 'StopActionGroup' };
    case 'SetArmCoord':
      if (![order.x, order.y, order.z].every(finite)) {
        throw new Error(`the motion of ${device}/${tool} is not an arm coordinate`);
      }
      return { call: 'SetArmCoord', x: Number(order.x), y: Number(order.y), z: Number(order.z) };
    case 'SetArmReset':
      return { call: 'SetArmReset' };
    default:
      throw new Error(`the motion of ${device}/${tool} is not a method the robot holds: ${String(call)}`);
  }
}

/** A pose in the place's own numbers and a heading in degrees, counter-clockwise from east. */
export interface Pose {
  x: number;
  y: number;
  heading: number;
}

/** What the rehearsal needs to turn millimetres into the place's own numbers. */
export interface MotionProfile {
  /** Place units per millimetre, across and up the place's own view. */
  unitPerMm: [number, number];
  /** Millimetres one gait cycle travels. */
  stride: number;
}

/**
 * How many place units one millimetre is, from the geography the place declares.
 *
 * The place's view is a box on the earth, so a millimetre is a different number of units across and up: the box is
 * stated in degrees and a degree of longitude is shorter the further from the equator it is. A place with no geography
 * keeps a plain one unit per metre, which is the sim's own rehearsal scale rather than a claim about a site.
 */
export function unitPerMm(place: Place): [number, number] {
  const bounds = place.geo?.bounds;
  if (!bounds) return [1 / 1000, 1 / 1000];
  const [, , vw, vh] = place.view ?? [0, 0, 1, 1];
  const [west, south, east, north] = bounds;
  const middle = ((south + north) / 2) * (Math.PI / 180);
  const metresPerDegreeAcross = 111320 * Math.cos(middle);
  const metresPerDegreeUp = 110540;
  const across = (east - west) * metresPerDegreeAcross * 1000;
  const up = (north - south) * metresPerDegreeUp * 1000;
  return [vw / Math.max(across, 1), vh / Math.max(up, 1)];
}

/** The heading as a bearing in [0, 360). */
function bearing(degrees: number): number {
  return ((degrees % 360) + 360) % 360;
}

/**
 * The pose an order leaves behind, dead reckoned from the robot's own units.
 *
 * `Move` is the robot's continuous gait: a direction taken as relative to where the unit faces, a rotation, and a number
 * of cycles. That frame is the seam's inference and not a verified reading: `common.kinematics`, which `rpc_server.py`
 * calls, is in the vendor SDK and not in the SpiderPi-Pro checkout, so the model states what it rehearses.
 *
 * A `RunAction` is the named group's nominal travel for one run, because the server accepts `times` and then ignores it.
 * `speed` is absent from both calculations by design: it is the robot's cycle timing (`1000 * (8 / speed)` in
 * `rpc_server.py`), so it changes how long the walk takes and not how far it goes.
 *
 * The heading turns counter-clockwise from east, and the place's y grows downward, so a forward step north is a
 * negative y.
 */
export function poseAfter(pose: Pose, order: MotionOrder, profile: MotionProfile): Pose {
  if (order.call === 'Move') {
    return moving(pose, pose.heading + order.direction, order.cycles * profile.stride, 0, order.rotation, profile);
  }
  if (order.call === 'RunAction') {
    const action = actionOf(order.action);
    if (!action) return pose;
    // One run, whatever `times` says: see the note above. The action table's own travel is the run's nominal.
    return moving(pose, pose.heading, action.forward, action.side, action.turn, profile);
  }
  return pose;
}

function moving(
  pose: Pose,
  direction: number,
  forward: number,
  side: number,
  turn: number,
  profile: MotionProfile,
): Pose {
  const radians = (direction * Math.PI) / 180;
  const cos = Math.cos(radians);
  const sin = Math.sin(radians);
  const [across, up] = profile.unitPerMm;
  return {
    x: pose.x + (forward * cos - side * sin) * across,
    y: pose.y + (-forward * sin - side * cos) * up,
    heading: bearing(pose.heading + turn),
  };
}
