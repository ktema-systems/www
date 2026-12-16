// The place's policy: what a unit may be told to do before the command reaches it.
//
// The sim stands where a device's own guard stands. A device on the network is guarded by something in front of it, so a
// rehearsal with no guard would pass every line the hardware refuses, and the first time the two disagree would be on the
// robot. The two rules here are the two the board can express: a step farther than the unit may travel in one command,
// and a destination off the ground it may stand on. Both are the project's declaration, keyed by the unit's kind, which
// is the same name its commands are read by, so this file names no unit and no project.
//
// A decision is recorded where a reading is. An allowed command moves the unit and the movement is the record; a refused
// one moves nothing and the refusal is the record, under the unit, naming the turn that asked. That is the audit half:
// the cockpit can say why a unit did not move without asking whoever asked it, and the reason sits in the same log as the
// movement it replaced.

/** One kind of unit's rules. A rule that is absent is one this place does not impose. */
export interface Policy {
  /** The farthest one command may move the unit, in the place's own coordinates. */
  maxStep?: number;
  /** The ground the unit may stand on, as [x0, y0, x1, y1]. */
  bounds?: [number, number, number, number];
}

/** The rule that refused a command, and what it was comparing. */
export interface Refusal {
  rule: 'step' | 'bounds';
  detail: string;
}

export type Decision = { allowed: true } | ({ allowed: false } & Refusal);

/** A project's rules, one per kind of unit. */
export type PolicyBook = Record<string, Policy>;

const round = (value: number): number => Math.round(value * 10) / 10;

/**
 * A project's policy as it declares it.
 *
 * A malformed rule is refused rather than dropped: a guard that silently imposed nothing is the failure this file exists
 * to prevent, and a project that wanted no rule would have declared none.
 */
export function policyBook(at: unknown): PolicyBook {
  if (at === undefined || at === null) return {};
  if (typeof at !== 'object' || Array.isArray(at)) {
    throw new Error('a policy names a rule per kind of unit, so it must be an object');
  }
  const book: PolicyBook = {};
  for (const [kind, rule] of Object.entries(at as Record<string, unknown>)) {
    book[kind] = policyOf(kind, rule);
  }
  return book;
}

function policyOf(kind: string, rule: unknown): Policy {
  if (typeof rule !== 'object' || rule === null || Array.isArray(rule)) {
    throw new Error(`the policy for ${kind} names the rules it imposes, so it must be an object`);
  }
  const { maxStep, bounds } = rule as { maxStep?: unknown; bounds?: unknown };
  const policy: Policy = {};
  if (maxStep !== undefined) {
    if (typeof maxStep !== 'number' || !Number.isFinite(maxStep) || maxStep < 0) {
      throw new Error(`the policy for ${kind} has a maxStep that is not a distance: ${String(maxStep)}`);
    }
    policy.maxStep = maxStep;
  }
  if (bounds !== undefined) {
    if (
      !Array.isArray(bounds) ||
      bounds.length !== 4 ||
      bounds.some((each) => typeof each !== 'number' || !Number.isFinite(each))
    ) {
      throw new Error(`the policy for ${kind} has bounds that are not four numbers: ${JSON.stringify(bounds)}`);
    }
    const [x0, y0, x1, y1] = bounds as [number, number, number, number];
    if (x1 < x0 || y1 < y0) {
      throw new Error(`the policy for ${kind} has a bounds that is inside out: ${JSON.stringify(bounds)}`);
    }
    policy.bounds = [x0, y0, x1, y1];
  }
  return policy;
}

/**
 * What the place says about one command.
 *
 * `from` is where the unit stands and `to` is where the command asks it to stand, before the ground the board keeps it on
 * has had its say: a policy is about the order, so a step that left the view and was clamped back is still a step the
 * unit was told to take.
 */
export function judge(policy: Policy | undefined, from: [number, number], to: [number, number]): Decision {
  if (!policy) return { allowed: true };
  if (policy.maxStep !== undefined) {
    const step = Math.hypot(to[0] - from[0], to[1] - from[1]);
    // A step that is exactly the limit is allowed, and the two sides are floats, so the comparison has a hair of room.
    if (step > policy.maxStep + 1e-9) {
      return { allowed: false, rule: 'step', detail: `${round(step)} > ${policy.maxStep}` };
    }
  }
  if (policy.bounds) {
    const [x0, y0, x1, y1] = policy.bounds;
    if (to[0] < x0 || to[0] > x1 || to[1] < y0 || to[1] > y1) {
      return {
        allowed: false,
        rule: 'bounds',
        detail: `${round(to[0])},${round(to[1])} outside ${x0},${y0}..${x1},${y1}`,
      };
    }
  }
  return { allowed: true };
}
