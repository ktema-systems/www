// The space's commands and entities as an MCP server, which is how an agent outside this process reaches them.
//
// Two surfaces, one source. `tools/*` is what an agent can do, and `resources/*` is what it can read: every entity is a
// resource carrying the place's declaration, the machine's commands, and where it stands now. Both are read from the
// sim's own room, so the console, a model, and an outside agent cannot disagree about a machine.
//
// A call runs as a direct turn (`/v1/calls`), which is the same lifecycle the console's planner reaches: intent, claim,
// facts, and the readings the caller gets back. There is no conversational pacing on this path, because a tool call is
// already the decision and waiting for a chat step would make an agent slower than the machine it drives.
//
// A subscription is the update side. The server opens the sim's live tail once, and a fact whose origin names a
// subscribed entity sends `notifications/resources/updated` for it. That is what makes a change to a spec, a position, or
// a status reach a client that did not ask again.
//
// The transport is stdio with one JSON-RPC message per line, which is the transport MCP defines for a local server. The
// protocol version is the one this build implements; a client that asks for another is answered with this one rather
// than refused, because a server has no way to implement a version it has not seen.
//
// Nothing about a project or a host is written here: the project and the sim's address come from the environment, with
// the demo's own defaults documented beside them.

import { pathToFileURL } from 'node:url';
import WebSocket from 'ws';
import { markOf } from './coordination';
import {
  memberOf as memberOfProject,
  resourceContents,
  resourceList,
  resourceOf as resourceOfProject,
  type EntitySnapshot,
} from './entity-resource';
import { TOOL_SEAM, type ToolSpec } from './tool-catalogue';
// The entity surface is re-exported here so the protocol and its test keep one import, and so a caller that already
// addresses this server does not have to know where the resource mapping lives.
export type { EntitySnapshot } from './entity-resource';

/** The project whose machines are published. */
const PROJECT = process.env.KLETOS_PROJECT ?? 'game';
/** The sim that answers for them. */
const SIM = process.env.KLETOS_SIM_URL ?? 'http://127.0.0.1:8890';
/** The MCP revision this server speaks. */
const PROTOCOL = '2024-11-05';

export interface ToolResult {
  text: string;
  isError?: boolean;
}


/** What a request needs answered: the catalogue, the entities, and the one call. */
export interface McpDeps {
  list(): Promise<ToolSpec[]>;
  call(name: string, args: Record<string, unknown>): Promise<ToolResult>;
  entities(): Promise<EntitySnapshot[]>;
  subscribe?(uri: string): void;
  unsubscribe?(uri: string): void;
}

/** The catalogue a sim publishes for its project. */
async function listFromSim(): Promise<ToolSpec[]> {
  const response = await fetch(`${SIM}/v1/tools?project=${encodeURIComponent(PROJECT)}`);
  if (!response.ok) throw new Error(`the sim answered ${response.status}`);
  return (await response.json()) as ToolSpec[];
}

/** Every entity the space stands, as the room reads it now. */
async function entitiesFromSim(): Promise<EntitySnapshot[]> {
  const response = await fetch(`${SIM}/v1/entities?project=${encodeURIComponent(PROJECT)}`);
  if (!response.ok) throw new Error(`the sim answered ${response.status}`);
  return (await response.json()) as EntitySnapshot[];
}

/** The resource name one entity is read at under the project this server answers for. */
export const resourceOf = (id: string): string => resourceOfProject(PROJECT, id);

/** The entity a resource name points at, or null for a name this server does not serve. */
export const memberOf = (uri: string): string | null => memberOfProject(PROJECT, uri);

/** The mark a tool call becomes: the command and the arguments the model gave it. */
function markFor(tool: string, args: Record<string, unknown>): string {
  const kept: Record<string, string> = {};
  for (const [key, value] of Object.entries(args)) {
    if (typeof value === 'string' || typeof value === 'number') kept[key] = String(value);
  }
  return markOf(tool, kept);
}

/**
 * One call, run as a direct turn of the machine it names.
 *
 * The unit is addressed directly, which is the one path that runs a command without a planner: the tool call already
 * chose the machine and the command. The answer is the facts the turn wrote, not an acknowledgement, and the call returns
 * when the machine's command has run.
 */
async function callSim(name: string, args: Record<string, unknown>): Promise<ToolResult> {
  const seam = name.indexOf(TOOL_SEAM);
  if (seam <= 0) return { text: `no machine is named in ${name}`, isError: true };
  const unit = name.slice(0, seam);
  const tool = name.slice(seam + TOOL_SEAM.length);
  const response = await fetch(`${SIM}/v1/calls?project=${encodeURIComponent(PROJECT)}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ unit, tool, args, caller: 'mcp' }),
  });
  const found = (await response.json()) as {
    error?: string;
    thread_id?: string;
    written?: { kind: string; origin: string; label?: string; content?: string | null }[];
    pending?: { tool_name: string; detail?: string }[];
  };
  if (!response.ok) return { text: found.error ?? `the sim answered ${response.status}`, isError: true };
  if (found.pending?.length) {
    return { text: `${unit} is waiting on a decision for ${found.pending[0].tool_name}` };
  }
  const written = found.written ?? [];
  if (!written.length) return { text: `${markFor(tool, args)} wrote nothing` };
  return {
    text: written
      .map((entry) => `${entry.kind.toUpperCase()} ${entry.origin} ${entry.label ?? ''} ${entry.content ?? ''}`.trimEnd())
      .join('\n'),
  };
}

/** The subscribed entity names, and the one live tail that feeds their notifications. */
const subscribed = new Set<string>();
let push: ((message: unknown) => void) | null = null;
let watcher: WebSocket | null = null;

/** Open the sim's live tail, once, and turn a fact under a subscribed entity into a resource notification. */
function watch(): void {
  if (watcher || !subscribed.size) return;
  const url = `${SIM.replace(/^http/, 'ws')}/stream?project=${encodeURIComponent(PROJECT)}&live=1`;
  const socket = new WebSocket(url);
  watcher = socket;
  socket.on('message', (raw) => {
    try {
      const event = JSON.parse(raw.toString()) as { origin?: string };
      const member = String(event.origin ?? '').split('/')[0];
      const uri = member ? resourceOf(member) : '';
      if (uri && subscribed.has(uri)) {
        push?.({ jsonrpc: '2.0', method: 'notifications/resources/updated', params: { uri } });
      }
    } catch {
      // A frame that is not JSON is not a reading, and a subscription is not the place to report a broken stream.
    }
  });
  socket.on('close', () => {
    if (watcher === socket) watcher = null;
    if (subscribed.size) setTimeout(watch, 1000);
  });
}

const live: McpDeps = {
  list: listFromSim,
  call: callSim,
  entities: entitiesFromSim,
  subscribe: (uri) => {
    subscribed.add(uri);
    watch();
  },
  unsubscribe: (uri) => {
    subscribed.delete(uri);
    if (!subscribed.size && watcher) {
      const socket = watcher;
      watcher = null;
      socket.close();
    }
  },
};

/**
 * One JSON-RPC message answered, or null when the message is a notification.
 *
 * The deps are handed in so a test can hold the protocol without a sim. A method this server does not implement is the
 * protocol's own error, `-32601`, rather than an empty result a client would read as a tool that did nothing.
 */
export async function handle(
  message: unknown,
  deps: McpDeps = live,
): Promise<{ jsonrpc: '2.0'; id: unknown; result?: unknown; error?: { code: number; message: string } } | null> {
  if (!message || typeof message !== 'object') return null;
  const request = message as { id?: unknown; method?: unknown; params?: unknown };
  const id = request.id ?? null;
  // A notification has no id and is never answered. `notifications/initialized` is the one a client sends after its
  // handshake, and the server has nothing to say about it.
  if (request.id === undefined) return null;
  const method = typeof request.method === 'string' ? request.method : '';
  const params = (request.params ?? {}) as Record<string, unknown>;

  if (method === 'initialize') {
    return {
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion: PROTOCOL,
        capabilities: { tools: {}, resources: { subscribe: true } },
        serverInfo: { name: 'kletos-space', version: '0.1.0' },
      },
    };
  }
  if (method === 'ping') return { jsonrpc: '2.0', id, result: {} };
  if (method === 'tools/list') {
    try {
      const tools = await deps.list();
      return {
        jsonrpc: '2.0',
        id,
        result: {
          tools: tools.map((tool) => ({
            name: tool.name,
            description: tool.description,
            inputSchema: tool.input,
          })),
        },
      };
    } catch (error) {
      return {
        jsonrpc: '2.0',
        id,
        error: { code: -32603, message: error instanceof Error ? error.message : String(error) },
      };
    }
  }
  if (method === 'tools/call') {
    const name = typeof params.name === 'string' ? params.name : '';
    const args = params.arguments && typeof params.arguments === 'object' ? (params.arguments as Record<string, unknown>) : {};
    if (!name) return { jsonrpc: '2.0', id, error: { code: -32602, message: 'a call names a tool' } };
    try {
      const said = await deps.call(name, args);
      return {
        jsonrpc: '2.0',
        id,
        result: { content: [{ type: 'text', text: said.text }], ...(said.isError ? { isError: true } : {}) },
      };
    } catch (error) {
      return {
        jsonrpc: '2.0',
        id,
        result: {
          content: [{ type: 'text', text: error instanceof Error ? error.message : String(error) }],
          isError: true,
        },
      };
    }
  }
  if (method === 'resources/list') {
    try {
      const entities = await deps.entities();
      return {
        jsonrpc: '2.0',
        id,
        result: { resources: resourceList(PROJECT, entities) },
      };
    } catch (error) {
      return {
        jsonrpc: '2.0',
        id,
        error: { code: -32603, message: error instanceof Error ? error.message : String(error) },
      };
    }
  }
  if (method === 'resources/read') {
    const uri = typeof params.uri === 'string' ? params.uri : '';
    const member = memberOf(uri);
    if (!member) return { jsonrpc: '2.0', id, error: { code: -32602, message: `no resource ${uri || '(none)'}` } };
    try {
      const entity = (await deps.entities()).find((each) => each.id === member);
      if (!entity) return { jsonrpc: '2.0', id, error: { code: -32602, message: `no resource ${uri}` } };
      return {
        jsonrpc: '2.0',
        id,
        result: { contents: resourceContents(uri, entity) },
      };
    } catch (error) {
      return {
        jsonrpc: '2.0',
        id,
        error: { code: -32603, message: error instanceof Error ? error.message : String(error) },
      };
    }
  }
  if (method === 'resources/subscribe' || method === 'resources/unsubscribe') {
    const uri = typeof params.uri === 'string' ? params.uri : '';
    if (!memberOf(uri)) return { jsonrpc: '2.0', id, error: { code: -32602, message: `no resource ${uri || '(none)'}` } };
    if (method === 'resources/subscribe') deps.subscribe?.(uri);
    else deps.unsubscribe?.(uri);
    return { jsonrpc: '2.0', id, result: {} };
  }
  return { jsonrpc: '2.0', id, error: { code: -32601, message: `no method ${method || '(none)'}` } };
}

/** The stdio loop: one message a line, one answer a line, and nothing else on stdout. */
async function main(): Promise<void> {
  push = (message) => process.stdout.write(`${JSON.stringify(message)}\n`);
  let rest = '';
  process.stdin.setEncoding('utf8');
  process.stdin.on('data', (chunk: string) => {
    rest += chunk;
    let cut = rest.indexOf('\n');
    while (cut >= 0) {
      const line = rest.slice(0, cut).trim();
      rest = rest.slice(cut + 1);
      if (line) void answer(line);
      cut = rest.indexOf('\n');
    }
  });
  // No exit on `end`: a request may still be in flight, and the process leaves when its last answer has been written.
}

async function answer(line: string): Promise<void> {
  let message: unknown;
  try {
    message = JSON.parse(line);
  } catch {
    process.stdout.write(`${JSON.stringify({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'not JSON' } })}\n`);
    return;
  }
  const reply = await handle(message);
  if (reply) process.stdout.write(`${JSON.stringify(reply)}\n`);
}

const invoked = process.argv[1] !== undefined && pathToFileURL(process.argv[1]).href === import.meta.url;
if (invoked) void main();
