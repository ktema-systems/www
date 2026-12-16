// The stack's channel: works' command surface, and the one place the frame speaks to a server.
//
// Delta draws a window over the stack works is a window over, and `run.sh` runs both in the same shell, so
// the reach to the server is the command surface that shell already exposes. A client written here would be a
// second statement of a contract that lives in `kletos-client`, and the two would drift at the first field
// the server renames.
//
// The shapes below are that surface: thirteen commands and four events. Arguments travel as camelCase, which
// is what a Tauri command takes, and the fields of an answer stay snake_case, which is what the server's own
// structs carry. Nothing above this file learns a field name: a panel that read `record_store` for itself
// would be the second statement this file exists to avoid.
//
// The shell is asked for rather than assumed. Tauri injects `__TAURI__` when the global is on and
// `__TAURI_INTERNALS__` either way, so both are checked. A browser, which is how this view is developed, has
// neither, and every command then reports that there is no shell to reach the stack through: that is the
// state a preview is in, and it is legible in a panel rather than thrown at a person as a crash.

import { host } from '@ssccsorg/skene-frame';

export { deviceViews, feed, frontUrl, NO_SHELL } from '@ssccsorg/skene-frame';

export interface AgentCapabilities {
  sessionful: boolean;
  streaming: boolean;
  tools: boolean;
  /** Whether the agent asks before it acts, which is what makes a decision travel to this view. */
  approval: boolean;
  parallel: boolean;
  transport: string;
}

export interface AgentStatus {
  name: string;
  kind: string;
  connected: boolean;
  ready: boolean;
  capabilities: AgentCapabilities;
  last_error: string | null;
  thread_version: number;
}

export interface Health {
  status: string;
  agent_connected: boolean;
  agent_ready: boolean;
  active_threads: number;
  record_store: string;
  agents: AgentStatus[];
}

/** The workspace a caller reaches: its name, and the ids the gateway's store says share it. */
export interface Workspace {
  name: string;
  participants: string[];
  accept: string | null;
}

export interface ThreadSummary {
  id: string;
  title: string | null;
  message_count: number;
  created_at: string;
  updated_at: string | null;
  agent: string | null;
  scope: string | null;
  waiting: number;
}

export interface Message {
  role: string;
  content: string | null;
  message_id: string | null;
  entry_type: string | null;
  tool_name: string | null;
  tool_status: string | null;
  author: string | null;
  timestamp: string | null;
}

export interface ThreadDetail {
  id: string;
  title: string | null;
  messages: Message[];
  /** Where this window sits in the thread's log, which is what reading backwards asks for again. */
  from: number;
  total: number;
  created_at: string;
  completed: boolean;
  turn_completed: number;
  waiting: number;
  parent: unknown;
}

/** One message of the turn in flight, whole, because a turn moves on and a delta would leave the rest behind. */
export interface PollMessage {
  message_id: string | null;
  role: string;
  entry_type: string | null;
  tool_name: string | null;
  tool_status: string | null;
  author: string | null;
  content: string;
  timestamp: string | null;
}

export interface ChatAccepted {
  task_id: string;
  status: string;
  thread_id: string;
}

export interface AttachmentInfo {
  owner: string;
  conversation: string;
  id: string;
  name: string;
  bytes: number;
  modified: number;
}

/** A tool call the agent is blocked on until a person decides. */
export interface PendingAuthorization {
  platform_thread_id: string;
  tool_call_id: string;
  tool_name: string;
  created_at: string;
}

export interface Resolved {
  status: string;
  allow: boolean;
  error: string | null;
}

export interface TurnOutcome {
  thread_id: string;
  content: string;
  message_id: string | null;
}

export interface FileEntry {
  relative_path: string;
  is_dir: boolean;
  size: number;
  modified: string;
  mime_type: string;
}

/** A listing and whether it is the whole of what was asked for: the walk has a cap. */
export interface FileListing {
  files: FileEntry[];
  truncated: boolean;
}

export interface Export {
  path: string;
  text: string;
}

/** What this app holds as busy, sent with a report because the hub cannot see a mark that outlived its turn. */
export interface BusyEntry {
  agent: string | null;
  submit: boolean;
  thread: string | null;
}

/** One progress report of a turn, as the shell emits it. */
export interface TurnProgress {
  agent: string | null;
  thread_id: string;
  content: string;
  bytes: number;
  message_id: string | null;
  entry_type: string | null;
  tool_name: string | null;
  tool_status: string | null;
  messages: PollMessage[];
}

export interface ApprovalProgress {
  agent: string | null;
  pending: PendingAuthorization[];
}

/** Whether the last probe answered, one line either way, and the whole report when it did. */
export interface StackState {
  up: boolean;
  detail: string;
  health: Health | null;
}

export interface Fields {
  baseUrl: string;
  token: string;
  accessId: string;
  accessSecret: string;
}

/**
 * The host binds 127.0.0.1, so a device cannot reach it by address and the tunnel's name is what there is to
 * open. This is the same stack works reaches, so it is the same name.
 */
export const DEFAULT_URL = 'https://klet.ktema.systems';

/**
 * The front a window opens: the launcher's when one named it, then the address a previous connect proved, then
 * the default. A window the launcher starts is a client of the stack that launcher serves, so the public name a
 * phone needs is not what that window should reach.
 */
export const frontFor = (launched: string | null, saved: string): string =>
  launched || saved || DEFAULT_URL;

/** Whether this view has a shell at all, which every panel that reaches the stack asks before it tries. */
export const reachable = (): boolean => host().reachable;

/** One command of the shell's surface, asked of the host the frame was drawn over. */
const ask = <T,>(command: string, args?: Record<string, unknown>): Promise<T> => host().ask<T>(command, args);

/**
 * The one-paste form, as `deploy/connect-string.sh` writes it.
 *
 * The parser is here rather than in the client because the four fields are what `connect` reads: this only
 * fills them, so what a person can see is what gets sent. Values are percent-encoded by the host and decoded
 * one at a time, rather than through a query parser, which would read a plus as a space.
 */
export const CONNECT_PREFIX = 'kletos://connect?';

export function parseConnectString(text: string): Fields {
  const given = text.trim();
  if (!given.startsWith(CONNECT_PREFIX)) {
    throw new Error(`not a connect string: it should start with ${CONNECT_PREFIX}`);
  }
  const parts = new Map<string, string>();
  for (const pair of given.slice(CONNECT_PREFIX.length).split('&')) {
    if (!pair) continue;
    const at = pair.indexOf('=');
    const key = at < 0 ? pair : pair.slice(0, at);
    const raw = at < 0 ? '' : pair.slice(at + 1);
    try {
      parts.set(key, decodeURIComponent(raw));
    } catch {
      throw new Error(`the connect string has a malformed value for ${key}`);
    }
  }
  const fields = {
    baseUrl: parts.get('url') ?? '',
    token: parts.get('token') ?? '',
    accessId: parts.get('access_id') ?? '',
    accessSecret: parts.get('access_secret') ?? '',
  };
  if (!fields.baseUrl) throw new Error('the connect string carries no url');
  if (!fields.token) throw new Error('the connect string carries no token');
  // Both or neither: the server refuses one alone, so a half pair is a string that cannot be used.
  if (Boolean(fields.accessId) !== Boolean(fields.accessSecret)) {
    throw new Error('the connect string carries half an Access pair, and the edge refuses a half pair');
  }
  return fields;
}

/** Prove the credentials and become connected, restarting the shell's own probe of the stack. */
export const connect = (fields: Fields) =>
  ask<Health>('connect', {
    baseUrl: fields.baseUrl,
    token: fields.token || null,
    accessClientId: fields.accessId || null,
    accessClientSecret: fields.accessSecret || null,
  });

export const serverHealth = () => ask<Health>('health');

export const workspaceOf = () => ask<Workspace>('workspace');

export const threadList = (agent: string | null, all = false) => ask<ThreadSummary[]>('threads', { agent, all });

export const threadOf = (threadId: string, agent: string | null, from?: number, limit?: number) =>
  ask<ThreadDetail | null>('thread', { threadId, agent, from, limit });

export const searchFiles = (query: string, dir: string | null, max: number) =>
  ask<FileListing>('search_files', { query, dir, max });

/** Submit a message and report progress until the turn completes, which is minutes for a real task. */
export const sendTurn = (body: {
  message: string;
  threadId: string | null;
  agent: string | null;
  timeoutSecs: number;
  watchApprovals: boolean;
  thinkingEffort: string;
  attachments: string[] | null;
}) => ask<TurnOutcome>('send', body);

/** Store a message in a thread without running a turn: what the people sharing a thread say to each other. */
export const writeNote = (body: { message: string; threadId: string | null; agent: string | null }) =>
  ask<ChatAccepted>('note', body);

/**
 * Upload one attachment. The bytes come through as an array because a device has no path the server could
 * read, so the file is read in the window and sent whole.
 */
export const attachFile = (body: { name: string; thread: string | null; data: number[] }) =>
  ask<AttachmentInfo>('attach', body);

export const pendingCalls = (agent: string | null) => ask<PendingAuthorization[]>('pending', { agent });

export const resolveCall = (body: { agent: string | null; platformThreadId: string; toolCallId: string; allow: boolean }) =>
  ask<Resolved>('resolve', body);

export const cancelTurn = (agent: string | null) => ask<void>('cancel', { agent });

export const diagnostics = (body: { agent: string | null; threadId: string | null; busy: BusyEntry[] }) =>
  ask<Export>('diagnostics', body);
