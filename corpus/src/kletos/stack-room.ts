// The stack's room: what the shell holding this window answers with.
//
// Nothing here reaches a server. The shell does, through the command surface in `works.ts`, and this file is the
// adapter between that surface and the room the panels ask for: a health report becomes a roster, a thread window
// becomes a list of messages, and a pending authorization becomes the call a person decides.
//
// Progress is where the two rooms genuinely differ, and the difference is the shell's own design rather than a
// gap. The sim pushes a turn whole on a socket of its own, while the shell emits it on `turn-progress` for the
// length of a `send`, because the promise `send` returns is the completion and these events are the view of the
// work. So a turn here is said with one long call, watched through three subscriptions, and ended by the room
// itself when that call settles.

import type {
  Agent,
  Message,
  PendingCall,
  Progress,
  Role,
  Room,
  ThreadSummary,
  Watchers,
} from '@ssccsorg/skene-frame';
import {
  attachFile,
  cancelTurn,
  feed,
  serverHealth,
  NO_SHELL,
  writeNote,
  pendingCalls as readPending,
  reachable,
  resolveCall,
  searchFiles,
  sendTurn,
  threadOf as readThread,
  threadList as readThreads,
  type AgentStatus,
  type ApprovalProgress,
  type Message as ShellMessage,
  type PendingAuthorization,
  type StackState,
  type ThreadSummary as ShellThread,
  type TurnProgress,
} from './works';

/** The events the shell emits, named where they are listened for rather than at each listener. */
const EVENT = {
  stack: 'stack-state',
  progress: 'turn-progress',
  approvals: 'turn-approvals',
} as const;

/** How much of a folder the shell is asked for at a time, which is the walk's own cap. */
const LOWER_CAP = 200;

/** How long a turn is waited on, which is the value works sends and the scale a real task runs at. */
const TURN_SECS = 1800;

const reason = (error: unknown): string => (error instanceof Error ? error.message : String(error));

/**
 * A role as the room names it.
 *
 * The shell's own vocabulary is user, assistant and note. Anything else is drawn as a note, which is the reading
 * that claims least: a fact by some other writer rather than the pilot's own words, or a turn's answer.
 */
function roleOf(role: string): Role {
  return role === 'user' || role === 'assistant' || role === 'system' ? role : 'note';
}

/**
 * One entry of a thread, gathered under the room's names.
 *
 * The id is the shell's when it has one, and built from the thread and the entry's own clock when it does not. A
 * fallback has to be stable across two reads of the same answer, because the store joins a turn to the thread it
 * settles into by id: an id that changed between reads would draw that entry twice.
 */
function messageOf(given: ShellMessage, thread: string): Message {
  return {
    id: given.message_id ?? `${thread}|${given.timestamp ?? ''}|${given.role}|${(given.content ?? '').slice(0, 32)}`,
    thread_id: thread,
    role: roleOf(given.role),
    content: given.content ?? '',
    entry_type: given.entry_type === 'tool_call' ? 'tool_call' : 'prose',
    tool_name: given.tool_name ?? undefined,
    tool_status: given.tool_status ?? undefined,
    author: given.author ?? undefined,
    at: given.timestamp ?? new Date().toISOString(),
  };
}

/** An agent as the room names it. A shell that is not ready to run a turn is not offering one. */
function agentOf(status: AgentStatus): Agent {
  return {
    id: status.name,
    kind: status.kind,
    status: status.connected && status.ready ? 'ready' : 'off',
    capabilities: { approval: status.capabilities.approval },
  };
}

/** A thread as the room names it: the shell's own fields, under the names the list is drawn with. */
function threadOf(given: ShellThread): ThreadSummary {
  return {
    id: given.id,
    agent: given.agent ?? '',
    title: given.title,
    message_count: given.message_count,
    created_at: given.created_at,
    activity_at: given.updated_at ?? given.created_at,
  };
}

/** A call a turn is blocked on. The shell reports one agent's own, so the caller says whose they are. */
function callOf(given: PendingAuthorization, agent: string): PendingCall {
  return {
    agent,
    tool_call_id: given.tool_call_id,
    platform_thread_id: given.platform_thread_id,
    tool_name: given.tool_name,
  };
}

/** One progress report of a turn, as the room's own entry list. */
function progressOf(given: TurnProgress): Progress {
  return {
    agent: given.agent ?? '',
    thread_id: given.thread_id,
    messages: given.messages.map((message) => messageOf(message, given.thread_id)),
    // A report is never the end here. The shell emits one while a `send` is running, and the call returning is
    // what ends the turn, which the room pushes as a completion of its own.
    done: false,
  };
}

export function stackRoom(prove: () => Promise<void>): Room {
  /**
   * The roster the last read saw.
   *
   * `send` watches approvals only for an agent that asks before it acts, so whether this one does has to be
   * answered before the turn goes and not after it: a turn already running is a turn nobody can watch.
   */
  let roster: Agent[] = [];

  /**
   * The calls standing, agent by agent.
   *
   * The shell reports them one agent at a time and the room's contract is the whole list, so the pieces are kept
   * here and offered together. This is the room's own bookkeeping rather than the store's, because the store
   * would have to know that a room's answer is a piece of one.
   */
  let parked: Record<string, PendingCall[]> = {};

  /** Where a turn's end goes. A shell's `send` settles at the end, so the push is made from here. */
  let held: Watchers | null = null;

  /**
   * The listing the last read saw, and every push since.
   *
   * Held so that a thread this window has just started can be told from one the listing already knows: a thread
   * is a row only once a read has seen it, and a panel cannot draw a thread it has no row for.
   */
  let listed: ThreadSummary[] = [];

  const approvalFor = (agent: string): boolean =>
    roster.find((each) => each.id === agent)?.capabilities.approval ?? false;

  const waitingNow = (): PendingCall[] => Object.values(parked).flat();

  /** Every agent's threads, which is what a room holding a workspace and its machines shows. */
  const listThreads = async (): Promise<ThreadSummary[]> => (await readThreads(null, true)).map(threadOf);

  const knows = (thread: string): boolean => listed.some((each) => each.id === thread);

  /**
   * Read the listing again, for a thread the held listing does not know.
   *
   * Reached for on that case rather than on every completion: an existing thread is already a row, and reading the
   * whole listing back after each of its turns would be a request per turn to redraw what is already there.
   */
  const relist = async (agent: string): Promise<void> => {
    try {
      listed = await listThreads();
      held?.threads(listed);
    } catch (error) {
      // The turn is over and its answer is on screen, so a listing that could not be read is a room out of step
      // rather than a lost turn, and it is said as what it is instead of being thrown at the person.
      held?.failure(agent, `the thread list could not be read after the turn: ${reason(error)}`);
    }
  };

  return {
    read: async () => {
      await prove();
      const report = await serverHealth();
      roster = report.agents.map(agentOf);
      const [threads, waiting] = await Promise.all([
        listThreads(),
        Promise.all(
          roster.map(async (agent) => (await readPending(agent.id)).map((each) => callOf(each, agent.id))),
        ),
      ]);
      listed = threads;
      parked = Object.fromEntries(roster.map((agent, at) => [agent.id, waiting[at] ?? []]));
      return { agents: roster, threads, waiting: waitingNow() };
    },

    open: async (_project, thread, window) => {
      const detail = await readThread(thread, null, window?.from, window?.limit);
      return {
        messages: (detail?.messages ?? []).map((message) => messageOf(message, thread)),
        from: detail?.from ?? 0,
        total: detail?.total ?? 0,
      };
    },

    files: async (_project, ask) => {
      // The shell walks the tree from the root the place declares, so what a member holds is read from the same place works
      // reads a mention from: the room asks, and a room without this member is asked nothing. What comes back are the
      // tree's own paths, which lead with that root, while a member is what the window reads and what a line about an
      // element leads with: the root comes off and the member goes on, and that is done here because this is the room that
      // knows how its own addresses are shaped.
      //
      // What the shell answers is what the tree under the asked path holds rather than one level of it, because its verb is
      // a walk (`search_files`) and not a listing: the shape of a level is therefore the levels under it, which is a gap in
      // this deployment and not in the room's contract, and it is left as it is rather than papered over. Addressed
      // through the member, an element of it is still named and still resolvable by the member it leads with.
      const root = ask.at ? `${ask.at}/` : '';
      const from = [ask.at, ask.dir].filter(Boolean).join('/');
      const listed = await searchFiles('', from || null, LOWER_CAP);
      const under = (path: string) => (root && path.startsWith(root) ? path.slice(root.length) : path);
      return listed.files.map((file) => ({
        name: `${ask.member}/${under(file.relative_path).replace(/\/$/, '')}`,
        dir: file.is_dir,
      }));
    },

    // The one member this room does not answer at all, kept as a note where it would stand: `asks`, which is what a
    // member can be asked. A stack deployment runs every line as a turn, so there is no command for the console to compose
    // and no control is drawn that promises one. The absent answer is the answer, and the `run` member below is missing for
    // the same reason: the shell grows a direct path and both members together.

    // The file a person chose is taken here and the shell files it for this caller, so the room's answer is the id and not
    // the bytes: what comes back is narrowed to the three things the composer draws, because a panel has no business
    // reading where a store put the file or when.
    attach: async (_project, body) => {
      const filed = await attachFile(body);
      return { id: filed.id, name: filed.name, bytes: filed.bytes };
    },

    say: async (_project, body) => {
      const asked = sendTurn({
        message: body.text,
        threadId: body.thread,
        agent: body.agent,
        timeoutSecs: TURN_SECS,
        watchApprovals: approvalFor(body.agent),
        thinkingEffort: body.effort,
        // The shell's own field, which the gateway reads: actus has none, so the gateway is what turns these into what the
        // agent is given, and a room handed none says so with null rather than with an empty list.
        attachments: body.attachments?.length ? body.attachments : null,
      });
      // The shell's `send` resolves when the turn is over, which is minutes for a real task, so it is run rather
      // than awaited. What a caller gets back now is the thread the turn went into, and a turn in a new thread
      // has no id until the server names one, which is why that answer may name no thread and the completion is
      // what moves the panel. A failure is reported twice on purpose: the line says what went wrong, and the
      // completion ends the turn so the panel stops saying one is running.
      void asked.then(
        (outcome) => {
          held?.progress({ agent: body.agent, thread_id: outcome.thread_id, messages: [], done: true });
          // A turn in a new thread is the case the panel has no row for, because the thread is one no read has
          // seen. A turn in a thread already listed needs nothing: its row is there and its own reports drew it.
          if (!knows(outcome.thread_id)) void relist(body.agent);
        },
        (error) => {
          held?.failure(body.agent, reason(error));
          held?.progress({ agent: body.agent, thread_id: body.thread ?? '', messages: [], done: true });
        },
      );
      return { thread_id: body.thread ?? '', message_id: null };
    },

    note: async (_project, body) => {
      const accepted = await writeNote({ message: body.text, threadId: body.thread, agent: body.agent });
      // A note that started a thread leaves a thread no read has seen, so the listing is read again for its row.
      if (!knows(accepted.thread_id)) void relist(body.agent);
      // The answer names the thread and not the entry, so what stands in the log is read back rather than guessed
      // at. That is the whole difference between a room that stores a line and a room that says it wrote one.
      return { thread_id: accepted.thread_id, message_id: null };
    },

    cancel: async (_project, agent) => {
      await cancelTurn(agent);
    },

    decide: async (_project, waiting, allow) => {
      // Dropped here as well as at the panel, because this room holds the pieces its whole-list answer is made of:
      // a call left standing here would come back on the next union of them.
      parked = {
        ...parked,
        [waiting.agent]: (parked[waiting.agent] ?? []).filter((each) => each.tool_call_id !== waiting.tool_call_id),
      };
      await resolveCall({
        agent: waiting.agent,
        platformThreadId: waiting.platform_thread_id,
        toolCallId: waiting.tool_call_id,
        allow,
      });
    },

    watch: (_project, watchers) => {
      held = watchers;
      if (!reachable()) {
        watchers.link('closed', NO_SHELL);
        return () => {
          held = null;
        };
      }

      // The shell is this room's channel, so the link is up as soon as the shell is here. Whether the stack
      // behind it answers is the shell's own report, which arrives on `stack-state` and is passed on unchanged.
      watchers.link('live');

      let gone = false;
      const stops: (() => void)[] = [];
      const hold = (stop: () => void) => {
        if (gone) stop();
        else stops.push(stop);
      };
      const subscribe = <T,>(event: string, handler: (payload: T) => void) => {
        void feed<T>(event, handler).then(hold);
      };

      subscribe<StackState>(EVENT.stack, (state) => watchers.link(state.up ? 'live' : 'closed', state.detail ?? null));

      subscribe<TurnProgress>(EVENT.progress, (given) => watchers.progress(progressOf(given)));

      subscribe<ApprovalProgress>(EVENT.approvals, (given) => {
        const agent = given.agent ?? '';
        parked = { ...parked, [agent]: given.pending.map((each) => callOf(each, agent)) };
        watchers.waiting(waitingNow());
      });

      return () => {
        gone = true;
        if (held === watchers) held = null;
        for (const stop of stops.splice(0)) stop();
      };
    },
  };
}
