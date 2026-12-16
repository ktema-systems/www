// The room a project answers through, held to the two things that make it a seam.
//
// The first is which room a project gets, because the project declares that and the console has no opinion about
// the space it is looking at. The second is what the stack's room makes of the shell's own shapes: a health
// report into a roster, a thread window into a message list, a pending authorization into a call a person
// decides. Nothing above the room may learn a field name, so that mapping is asserted here rather than
// discovered in a panel.
//
// The shell is stubbed at the one place the frame meets it, which is the `invoke` the init script leaves on the
// window. That is deliberate: these tests drive the real command surface in `lib/works.ts` and the real adapter
// over it, so what is being held is the path a window actually takes rather than a mock of it.

import { afterEach, expect, test, vi } from 'vitest';

import { installHost } from './host';
import { roomFor, type Agent, type PendingCall, type Progress, type ThreadSummary, type Watchers } from '@ssccsorg/skene-frame/lib/channel';

const bridge = globalThis as unknown as Record<string, unknown>;

interface Answer {
  command: string;
  args: Record<string, unknown>;
}

/** A shell as the frame sees it, answering by command name and reporting everything it was asked. */
function shell(answers: Record<string, unknown>): Answer[] {
  const asked: Answer[] = [];
  const invoke = async (command: string, args: Record<string, unknown> = {}) => {
    asked.push({ command, args });
    if (!(command in answers)) throw new Error(`this test answers no ${command}`);
    return answers[command];
  };
  bridge.__TAURI_INTERNALS__ = { invoke };
  installHost(bridge);
  return asked;
}

/** A shell's event bus, as the frame sees it, with the handlers a test can push into. */
function events(): Map<string, (payload: unknown) => void> {
  const handlers = new Map<string, (payload: unknown) => void>();
  bridge.__TAURI__ = {
    core: {},
    event: {
      listen: async (event: string, handler: (message: { payload: unknown }) => void) => {
        handlers.set(event, (payload) => handler({ payload }));
        return () => handlers.delete(event);
      },
    },
  };
  installHost(bridge);
  return handlers;
}

/** The watchers a test records, with the ones it does not care about left as no-ops. */
function recording(overrides: Partial<Watchers> = {}) {
  const seen = {
    links: [] as string[],
    agents: [] as Agent[][],
    threads: [] as ThreadSummary[][],
    waiting: [] as PendingCall[][],
    progress: [] as Progress[],
    failures: [] as string[],
  };
  const watchers: Watchers = {
    link: (link, detail) => seen.links.push(detail ? `${link}: ${detail}` : link),
    agents: (agents) => seen.agents.push(agents),
    threads: (threads) => seen.threads.push(threads),
    waiting: (waiting) => seen.waiting.push(waiting),
    progress: (progress) => seen.progress.push(progress),
    failure: (agent, detail) => seen.failures.push(`${agent}: ${detail}`),
    ...overrides,
  };
  return { seen, watchers };
}

afterEach(() => {
  delete bridge.__TAURI__;
  delete bridge.__TAURI_INTERNALS__;
  installHost(bridge);
});

const AGENT = {
  name: 'claude',
  kind: 'coding',
  connected: true,
  ready: true,
  capabilities: { sessionful: true, streaming: true, tools: true, approval: true, parallel: false, transport: 'acp' },
  last_error: null,
  thread_version: 3,
};

const HEALTH = { status: 'ok', agent_connected: true, agent_ready: true, active_threads: 1, record_store: 'acta', agents: [AGENT] };

const THREADS = [
  {
    id: 't1',
    title: 'move a file',
    message_count: 2,
    created_at: '2026-10-11T03:14:00Z',
    updated_at: '2026-10-11T03:20:00Z',
    agent: 'claude',
    scope: null,
    waiting: 0,
  },
];

const WINDOW = {
  id: 't1',
  title: null,
  messages: [
    {
      role: 'user',
      content: 'move it',
      message_id: 'm1',
      entry_type: 'prose',
      tool_name: null,
      tool_status: null,
      author: null,
      timestamp: '2026-10-11T03:14:00Z',
    },
    {
      role: 'assistant',
      content: '**Tool Call: read-file**\nStatus: complete\nok',
      message_id: null,
      entry_type: 'tool_call',
      tool_name: 'read-file',
      tool_status: 'complete',
      author: null,
      timestamp: '2026-10-11T03:15:00Z',
    },
  ],
  from: 0,
  total: 2,
  created_at: '2026-10-11T03:14:00Z',
  completed: true,
  turn_completed: 1,
  waiting: 0,
  parent: null,
};

test('a project that names the stack is read through the shell, a page at a time', async () => {
  const asked = shell({ health: HEALTH, threads: THREADS, pending: [] });
  const read = await roomFor('stack', async () => {}).read('digital');

  expect(asked.map((each) => each.command)).toEqual(['health', 'threads', 'pending']);
  // Every agent's threads in one list, which is what a room holding a workspace and its machines shows.
  expect(asked[1].args).toEqual({ agent: null, all: true });
  // The shell reports the calls an agent at a time, so the roster is what says whose are asked for.
  expect(asked[2].args).toEqual({ agent: 'claude' });

  expect(read.agents).toEqual([{ id: 'claude', kind: 'coding', status: 'ready', capabilities: { approval: true } }]);
  expect(read.threads).toEqual([
    {
      id: 't1',
      agent: 'claude',
      title: 'move a file',
      message_count: 2,
      created_at: '2026-10-11T03:14:00Z',
      activity_at: '2026-10-11T03:20:00Z',
    },
  ]);
  expect(read.waiting).toEqual([]);
});

test('a project that names nothing is read from the sim, on the sim own port', async () => {
  const asked: string[] = [];
  const real = globalThis.fetch;
  globalThis.fetch = (async (input: unknown) => {
    asked.push(String(input));
    return { ok: true, status: 200, json: async () => [] };
  }) as unknown as typeof fetch;
  try {
    const read = await roomFor(undefined, async () => {}).read('drive');
    expect(asked).toEqual([
      'http://127.0.0.1:8790/v1/agents?project=drive',
      'http://127.0.0.1:8790/v1/threads?project=drive',
      'http://127.0.0.1:8790/v1/pending?project=drive',
    ]);
    expect(read).toEqual({ agents: [], threads: [], waiting: [] });
  } finally {
    globalThis.fetch = real;
  }
});

test('a thread window becomes a message list, and an entry with no id gets one two reads agree on', async () => {
  shell({ thread: WINDOW });
  const room = roomFor('stack', async () => {});
  const first = (await room.open('digital', 't1')).messages;
  const again = (await room.open('digital', 't1')).messages;

  expect(first[0]).toEqual({
    id: 'm1',
    thread_id: 't1',
    role: 'user',
    content: 'move it',
    entry_type: 'prose',
    tool_name: undefined,
    tool_status: undefined,
    author: undefined,
    at: '2026-10-11T03:14:00Z',
  });
  expect(first[1].role).toBe('assistant');
  expect(first[1].entry_type).toBe('tool_call');
  expect(first[1].tool_status).toBe('complete');
  // The store joins a turn to the thread it settles into by id, so an id that changed between reads would draw
  // that entry twice.
  expect(first[1].id).toBe(again[1].id);
});

test('a turn goes out with the arguments works sends, and the room pushes the end the shell does not', async () => {
  const asked = shell({ health: HEALTH, threads: THREADS, pending: [], send: { thread_id: 't9', content: 'done', message_id: 'm9' } });
  const room = roomFor('stack', async () => {});
  // The roster is read before a turn, because whether this agent asks before it acts is settled then.
  await room.read('digital');
  const { seen, watchers } = recording();
  const stop = room.watch('digital', watchers);

  const written = await room.say('digital', { agent: 'claude', thread: null, text: 'read the tree', effort: 'max' });
  // The thread is the shell's to name, and a turn in a new thread has none until the server names one.
  expect(written).toEqual({ thread_id: '', message_id: null });

  await vi.waitFor(() => expect(seen.progress).toHaveLength(1));
  expect(seen.progress[0]).toEqual({ agent: 'claude', thread_id: 't9', messages: [], done: true });
  expect(seen.failures).toEqual([]);

  expect(asked.find((each) => each.command === 'send')?.args).toEqual({
    message: 'read the tree',
    threadId: null,
    agent: 'claude',
    timeoutSecs: 1800,
    watchApprovals: true,
    thinkingEffort: 'max',
    attachments: null,
  });
  stop();
});

test('a turn the shell refuses after it started is named, and the turn is ended anyway', async () => {
  shell({ health: HEALTH, threads: THREADS, pending: [] });
  const room = roomFor('stack', async () => {});
  await room.read('digital');
  const { seen, watchers } = recording();
  const stop = room.watch('digital', watchers);

  await room.say('digital', { agent: 'claude', thread: 't1', text: 'go', effort: 'high' });

  // Both, and in that order: the line says what went wrong, and the completion is what stops the panel saying a
  // turn is running.
  await vi.waitFor(() => expect(seen.failures).toHaveLength(1));
  expect(seen.failures[0]).toBe('claude: this test answers no send');
  expect(seen.progress).toEqual([{ agent: 'claude', thread_id: 't1', messages: [], done: true }]);
  stop();
});

test('a note answers with the thread the server named and no entry, so the panel reads it back', async () => {
  shell({ note: { task_id: 'task-1', status: 'accepted', thread_id: 't4' } });
  const written = await roomFor('stack', async () => {}).note('digital', { agent: 'claude', thread: null, text: 'a note' });
  expect(written).toEqual({ thread_id: 't4', message_id: null });
});

test('the calls the room holds are offered whole, gathered from agents reported one at a time', async () => {
  const handlers = events();
  const other = { ...AGENT, name: 'krisna' };
  shell({ health: { ...HEALTH, agents: [AGENT, other] }, threads: [], pending: [] });
  const room = roomFor('stack', async () => {});
  await room.read('digital');

  const { seen, watchers } = recording();
  const stop = room.watch('digital', watchers);
  await vi.waitFor(() => expect(handlers.has('turn-approvals')).toBe(true));

  const call = (tool: string) => [{ platform_thread_id: `${tool}-p`, tool_call_id: `${tool}-c`, tool_name: tool, created_at: '' }];
  handlers.get('turn-approvals')?.({ agent: 'claude', pending: call('read-file') });
  expect(seen.waiting.at(-1)?.map((each) => `${each.agent}:${each.tool_name}`)).toEqual(['claude:read-file']);

  // The room's contract is the whole list, so one agent's own does not replace what another agent is holding.
  handlers.get('turn-approvals')?.({ agent: 'krisna', pending: call('write-file') });
  expect(seen.waiting.at(-1)?.map((each) => `${each.agent}:${each.tool_name}`)).toEqual([
    'claude:read-file',
    'krisna:write-file',
  ]);
  stop();
});

test('a room with no shell says so rather than pretending the stack answered', async () => {
  const room = roomFor('stack', async () => {});
  const { seen, watchers } = recording();
  const stop = room.watch('digital', watchers);
  expect(seen.links).toEqual(['closed: this view has no shell to reach the stack through']);
  stop();
});

// A thread is a row only once a read has seen it, and the panel opens on a thread that exists. So a turn that
// started a thread is the case the listing has to be read for: without it the turn's answer stands in the log
// under an id no row carries, and the room looks like it lost the thread it just made.
test('a turn that started a thread reads the listing again, for the row it has none of', async () => {
  const threadRows: unknown[] = [];
  const asked = shell({ health: HEALTH, threads: threadRows, pending: [], send: { thread_id: 't9', content: 'done', message_id: 'm9' } });
  const room = roomFor('stack', async () => {});
  await room.read('digital');
  const { seen, watchers } = recording();
  const stop = room.watch('digital', watchers);

  // The server names a thread and holds it from then on, which is what the listing answers with after the turn.
  threadRows.push({
    id: 't9',
    title: 'a new subject',
    message_count: 1,
    created_at: '2026-10-11T04:00:00Z',
    updated_at: null,
    agent: 'claude',
    scope: null,
    waiting: 0,
  });
  await room.say('digital', { agent: 'claude', thread: null, text: 'a new subject', effort: 'high' });

  await vi.waitFor(() => expect(seen.threads).toHaveLength(1));
  expect(seen.threads[0].map((each) => each.id)).toEqual(['t9']);
  expect(asked.filter((each) => each.command === 'threads'), 'the read happened, and not the one the load made').toHaveLength(2);
  stop();
});

test('a turn in a thread the listing already holds is not read back', async () => {
  const asked = shell({ health: HEALTH, threads: THREADS, pending: [], send: { thread_id: 't1', content: 'done', message_id: 'm2' } });
  const room = roomFor('stack', async () => {});
  await room.read('digital');
  const { seen, watchers } = recording();
  const stop = room.watch('digital', watchers);

  await room.say('digital', { agent: 'claude', thread: 't1', text: 'carry on', effort: 'high' });
  await vi.waitFor(() => expect(seen.progress).toHaveLength(1));
  expect(seen.threads, 'its row is already there').toEqual([]);
  expect(asked.filter((each) => each.command === 'threads')).toHaveLength(1);
  stop();
});

/**
 * The sim's half of the same seam: the board and the records it holds.
 *
 * The demonstration's projects are a file and its records are the engine's texts, and they are served from the room's
 * own address rather than left to the window's build. That is what makes the frame's data an answer from an
 * implementation of the contract rather than the app's own reading of itself, which is what a real board or a real
 * volume would plug into: the same window with another room behind it.
 */
test('the sim serves the board and a record from its own address', async () => {
  const asked: string[] = [];
  vi.stubGlobal('fetch', async (url: URL | string) => {
    asked.push(String(url));
    if (String(url).includes('/v1/board')) {
      return { ok: true, json: async () => ({ note: 'the board', projects: [{ id: 'game', resources: [] }] }) };
    }
    return { ok: true, json: async () => ({ text: 'a record' }) };
  });

  const room = roomFor('sim', async () => {});
  expect((await room.board?.())?.note).toBe('the board');
  expect(await room.record?.('game')).toBe('a record');
  expect(asked[0], 'the board is asked without a project to name it with').toContain('/v1/board');
  expect(asked[1]).toContain('/v1/record');
  expect(asked[1]).toContain('project=game');

  vi.unstubAllGlobals();
});

test('a room that holds neither offers neither, and leaves the board to the window', () => {
  const room = roomFor('stack', async () => {});
  expect(room.board).toBeUndefined();
  expect(room.record).toBeUndefined();
});

test('the sim answers what a member can be asked, and asks about the member it was named', async () => {
  const asked: string[] = [];
  vi.stubGlobal('fetch', async (url: string | URL) => {
    asked.push(String(url));
    return { ok: true, json: async () => [{ name: 'hub-turn', does: 'turn the hub' }] };
  });

  const sim = roomFor('sim', async () => {});
  expect(sim.asks, 'the sim runs its machines own commands').toBeDefined();
  expect(await sim.asks?.('game', 'rover-1')).toEqual([{ name: 'hub-turn', does: 'turn the hub' }]);
  expect(asked[0]).toContain('/v1/asks');
  expect(asked[0], 'the member is the one the control is drawn for').toContain('member=rover-1');

  vi.unstubAllGlobals();
});

test('a deployment with no executor-side path answers nothing about what a member can be asked', () => {
  // The stack runs every line as a turn, so there is no command for the console to compose: the room says so by not having
  // the member, and the console draws no control rather than one whose every press is refused.
  expect(roomFor('stack', async () => {}).asks).toBeUndefined();
});

test('a member own elements are asked for by the level within the member, and stated under it', async () => {
  const asked: string[] = [];
  vi.stubGlobal('fetch', async (url: string | URL) => {
    asked.push(String(url));
    return { ok: true, json: async () => ({ files: [{ name: 'rover-1/hub/motor', dir: false }] }) };
  });

  const sim = roomFor('sim', async () => {});
  // The three facts travel as they are, because the room is what turns them into a reading: a window that resolved either
  // the namespace or where the elements live would be a second opinion about the deployment's own place.
  const found = await sim.files?.('game', { member: 'rover-1', at: 'rover-1', dir: 'hub' });
  expect(found).toEqual([{ name: 'rover-1/hub/motor', dir: false }]);
  expect(asked[0]).toContain('member=rover-1');
  expect(asked[0]).toContain('at=rover-1');
  expect(asked[0], 'the level within the member and not the member again').toContain('dir=hub');

  vi.unstubAllGlobals();
});

test('a file a turn carries goes out as the shell own field, by id and not by bytes', async () => {
  const asked = shell({
    health: HEALTH,
    threads: THREADS,
    pending: [],
    send: { thread_id: 't9', content: 'done', message_id: 'm9' },
  });
  const room = roomFor('stack', async () => {});
  await room.read('digital');

  await room.say('digital', { agent: 'claude', thread: null, text: 'read this', effort: 'high', attachments: ['a7'] });
  await vi.waitFor(() => expect(asked.some((each) => each.command === 'send')).toBe(true));
  expect(
    asked.find((each) => each.command === 'send')?.args.attachments,
    'the ids the room filed them under, because the room already holds the files',
  ).toEqual(['a7']);
});

test('a file the stack took is what the shell filed, narrowed to what the composer draws', async () => {
  shell({
    attach: { owner: 'admin', conversation: 't9', id: 'a7', name: 'notes.txt', bytes: 19, modified: 1780000000 },
  });
  const room = roomFor('stack', async () => {});
  const attach = room.attach;
  expect(attach, 'the stack is a room that takes files').toBeDefined();

  const taken = await attach?.('digital', { name: 'notes.txt', thread: 't9', data: [1, 2, 3] });
  // Which store owner the file was filed under, and when, are the shell's own business: nothing above the room reads
  // either, so what comes back is the three things a chip draws and a line names.
  expect(taken).toEqual({ id: 'a7', name: 'notes.txt', bytes: 19 });
});
