// One round of the game, played against a room and held to what the project declares.
//
// The game is the harness the rest of the work is developed against, so what it has to be is cheap to run and honest
// about what happened: a round is a member told a line, the machines that line reaches through the project's own `tells`
// wiring, and the records each of them writes. What the round should be, and whether the records are it, is
// `tools/round-flow`; this is the part that speaks to a room and says what it found.
//
//   npx tsx tools/round.ts [--project game] [--member rover-1] [--say ':wheel-drive'] [--runs 1] [--url http://127.0.0.1:8790]
//
// The room is a process the caller starts; this speaks to it and nothing else. A run with `--runs 500` is what a change to
// a command, a part or a link is checked with, which is the reason the pace is a flag: a room's own pace is what a pilot
// watches, and a harness is not a pilot.

import { flowOf, heldTo, recordsOf, type Wire } from './round-flow';

function flag(name: string, fallback: string): string {
  const at = process.argv.indexOf(`--${name}`);
  return at === -1 ? fallback : (process.argv[at + 1] ?? fallback);
}

const project = flag('project', 'game');
const member = flag('member', 'rover-1');
const line = flag('say', ':wheel-drive');
const runs = Number(flag('runs', '1'));
const base = flag('url', 'http://127.0.0.1:8790').replace(/\/$/, '');

/** The room's live feed, read as records until a round's own count has arrived. */
class Feed {
  private socket: WebSocket;
  readonly seen: Wire[] = [];
  private check: (() => void) | null = null;

  constructor() {
    this.socket = new WebSocket(`${base.replace(/^http/, 'ws')}/stream?project=${project}&pace=0`);
    this.socket.addEventListener('message', (event) => {
      try {
        this.seen.push(JSON.parse(String(event.data)) as Wire);
      } catch {
        return;
      }
      this.check?.();
    });
  }

  open(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.socket.addEventListener('open', () => resolve());
      this.socket.addEventListener('error', () => reject(new Error(`the room at ${base} refused the feed`)));
    });
  }

  /**
   * What lands from `from` until `count` records have arrived, or until the wait runs out.
   *
   * The round's own size is known, because the flow says what each turn declares, claims and writes, so the wait is for a
   * count and not for a silence: a silence is a fixed price on every run, and a harness that pays it runs tens of rounds a
   * second instead of hundreds. A wait that runs out answers with what did arrive, and the holding then says which hop it
   * was short of.
   */
  until(from: number, count: number, timeout: number): Promise<Wire[]> {
    return new Promise((resolve) => {
      const done = () => {
        clearTimeout(limit);
        this.check = null;
        resolve(this.seen.slice(from));
      };
      if (this.seen.length - from >= count) {
        done();
        return;
      }
      const limit = setTimeout(done, timeout);
      this.check = () => {
        if (this.seen.length - from >= count) done();
      };
    });
  }

  close(): void {
    this.socket.close();
  }
}

const flow = flowOf(project, member, line);
if (!flow.length) throw new Error(`no member ${member} runs any of "${line}", so there is no round to play`);
const expected = recordsOf(flow);

const feed = new Feed();
await feed.open();
// What the feed replays is the room's whole log; a round is what lands after it.
await feed.until(0, 1, 2000);
await new Promise((resolve) => setTimeout(resolve, 120));
let mark = feed.seen.length;

let failed = 0;
let last = 0;
const started = Date.now();

for (let run = 1; run <= runs; run += 1) {
  // A machine in a turn is refused the next one, and a turn is not over when its last record lands: the room ends the turn
  // once the chain it told has returned, which is what keeps a round's hops in order. So the line is offered until the
  // room takes it rather than thrown at a room that is still finishing the round before.
  const until = Date.now() + 5000;
  let posted: Response | null = null;
  while (Date.now() < until) {
    // The pace is the room's to spend on a pilot watching it; a run that is being held to its declaration spends none.
    posted = await fetch(`${base}/v1/chat?project=${project}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ agent: member, thread_id: null, message: line, effort: 'medium', timer: 0 }),
    });
    if (posted.status !== 409) break;
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
  if (!posted?.ok) throw new Error(`the room refused the line: ${posted?.status} ${await posted?.text()}`);

  const landed = await feed.until(mark, expected, 2000);
  mark += landed.length;
  last = landed.length;
  const wrong = heldTo(flow, landed);
  const writers = landed
    .filter((each) => each.kind === 'intent')
    .map((each) => each.origin ?? '')
    .join(' > ');
  if (wrong) {
    failed += 1;
    console.log(`run ${run}  FAILED  ${wrong}`);
  } else if (runs === 1) {
    console.log(`run ${run}  ${writers}`);
    for (const hop of flow) {
      console.log(`  ${hop.member}  ${hop.commands.map((each) => each.tool).join(', ')}`);
    }
  } else {
    console.log(`run ${run}  ${writers}  ${landed.length} records`);
  }
}

const spent = Date.now() - started;
console.log(
  runs === 1
    ? `${flow.length} turns, ${last} records`
    : `${runs} runs, ${runs - failed} matched, ${failed} mismatched, ${spent}ms (${Math.round(spent / runs)}ms a round)`,
);
feed.close();
// The flow is a claim about the declaration as much as about the run, so a mismatch is what this exits on.
process.exit(failed ? 1 : 0);
