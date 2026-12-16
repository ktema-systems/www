import { create } from 'zustand';
import {
  DEFAULT_URL,
  diagnostics,
  connect as reach,
  serverHealth,
  workspaceOf,
  type AgentStatus,
  type BusyEntry,
  type Export,
  type Fields,
  type StackState,
  type Workspace,
} from './works';

// The stack this frame is a window over: who answers, what store holds the record, and the credential that
// was proved.
//
// The four fields are kept under works' own keys, because the two windows reach one stack. A second set of
// keys would ask the same person for the same credential twice and would let the two windows sit on
// different servers, which is the drift this whole surface is built to avoid.
//
// What is typed is not what is stored. The values a person is editing live in the form, and only a connect
// the server answered writes them here: a typo saved over a pair that worked leaves a window locked out of
// its own server on the next launch, and the server's answer is the only thing that can tell the two apart.
//
// `live` and `down` are the stack's own report rather than this frame's guess. The shell probes every two
// seconds and emits the answer, and a frame that marked itself online because a request once succeeded would
// keep saying so after the stack went away.

const KEYS = {
  url: 'kletos.url',
  token: 'kletos.token',
  accessId: 'kletos.access.id',
  accessSecret: 'kletos.access.secret',
} as const;

/**
 * Where the credential a previous run proved is kept.
 *
 * A window with no storage at all is one where nothing was remembered, so the fields read empty and a write is dropped
 * rather than thrown. It is the same tolerance the arrangement's own storage shows, and it is what keeps this module
 * loadable where there is no browser: the store below reads it as it is created.
 */
const memory = (): Storage | null => (typeof localStorage === 'undefined' ? null : localStorage);

function stored(): Fields {
  const read = (key: string) => memory()?.getItem(key) ?? '';
  return {
    baseUrl: read(KEYS.url) || DEFAULT_URL,
    token: read(KEYS.token),
    accessId: read(KEYS.accessId),
    accessSecret: read(KEYS.accessSecret),
  };
}

/** Whether a previous run connected. The url is written only by a connect that proved the rest. */
export const everConnected = (): boolean => (memory()?.getItem(KEYS.url) ?? '') !== '';

/**
 * The proof in flight, if one is.
 *
 * The frame's own launch and a room asking to be let in can want the credential proved in the same moment, and
 * two connects would start two probes of one stack, each with a client of its own. So a second caller joins the
 * first rather than starting one.
 */
let proving: Promise<boolean> | null = null;

interface ConnectState {
  fields: Fields;
  agents: AgentStatus[];
  recordStore: string;
  workspace: Workspace | null;
  live: boolean;
  down: string | null;
  /** A connect is in flight, which is the one state the form's button has to answer for. */
  busy: boolean;
  error: string | null;
  connect: (fields: Fields, remember?: boolean) => Promise<boolean>;
  /** Prove the credential this frame holds, once, for whatever needs the stack to answer. */
  prove: () => Promise<void>;
  refresh: () => Promise<void>;
  report: (busy: BusyEntry[]) => Promise<Export>;
  applyStack: (state: StackState) => void;
}

export const useConnect = create<ConnectState>((set, get) => ({
  fields: stored(),
  agents: [],
  recordStore: '',
  workspace: null,
  live: false,
  down: null,
  busy: false,
  error: null,

  connect: (fields, remember = true) => {
    if (proving) return proving;
    proving = (async () => {
      set({ busy: true, error: null });
      try {
        const health = await reach(fields);
        set({ fields, agents: health.agents, recordStore: health.record_store ?? '', live: true, down: null });
        // Now, and not before: the command proves the token with an authenticated call of its own, so reaching
        // this line is what says the values are good. A front the launcher handed over is not saved: it belongs
        // to this launch, and the address a person saved is the one their phone and their next bundle open.
        if (remember) {
          memory()?.setItem(KEYS.url, fields.baseUrl);
          memory()?.setItem(KEYS.token, fields.token);
          memory()?.setItem(KEYS.accessId, fields.accessId);
          memory()?.setItem(KEYS.accessSecret, fields.accessSecret);
        }
        // The workspace is what the rest of the frame works in, so it is read once the credential is proved. A
        // server that is not the gateway has no such route, so a failure leaves it unnamed rather than turning
        // a working connection into a broken one.
        await get().refresh();
        return true;
      } catch (error) {
        set({ live: false, error: error instanceof Error ? error.message : String(error) });
        return false;
      } finally {
        set({ busy: false });
        proving = null;
      }
    })();
    return proving;
  },

  prove: async () => {
    if (get().live) return;
    if (await get().connect(get().fields)) return;
    // The caller is a room that was about to ask the stack something, so a proof that did not hold is a reason to
    // refuse the question rather than to answer it from nothing.
    throw new Error(get().error ?? 'the stack did not answer this window');
  },

  refresh: async () => {
    try {
      const health = await serverHealth();
      set({ agents: health.agents, recordStore: health.record_store ?? '', live: true, down: null });
    } catch (error) {
      set({ live: false, down: error instanceof Error ? error.message : String(error) });
      return;
    }
    try {
      set({ workspace: await workspaceOf() });
    } catch {
      set({ workspace: null });
    }
  },

  report: async (busy) => {
    const { agents } = get();
    // The agent on screen is the one a stalled turn is about, and a report that named none would leave the
    // reader to guess which of the roster the thread belonged to.
    const agent = agents[0]?.name ?? null;
    return diagnostics({ agent, threadId: null, busy });
  },

  // The probe's own answer, applied as it arrives: a whole report comes with it when the server answered, so
  // the roster is read from here rather than asked for again on every tick.
  applyStack: (state) =>
    set({
      live: state.up,
      down: state.up ? null : state.detail,
      ...(state.health
        ? { agents: state.health.agents, recordStore: state.health.record_store ?? '' }
        : {}),
    }),
}));
