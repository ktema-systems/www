// The MCP seam: a machine's command published as a tool, an entity published as a resource, and a call run directly.
//
// The protocol is held without a sim and without a process: `handle` is handed the things a request needs, so what is
// tested is the shape a client reads, not the transport. The transport is one JSON message a line and adds nothing to
// the protocol.

import { expect, test } from 'vitest';
import { handle, memberOf, resourceOf, type EntitySnapshot, type McpDeps } from '../tools/mcp-server';

const TOOL = {
  name: 'rover-1__move',
  description: 'rover-1 (wheel) runs move',
  unit: 'rover-1',
  tool: 'move',
  input: {
    type: 'object' as const,
    properties: { to: { type: 'string' as const, description: 'the unit to go to' } },
  },
};

const ENTITY: EntitySnapshot = {
  id: 'rover-1',
  kind: 'wheel',
  role: null,
  status: 'ready',
  abilities: ['move'],
  commands: [{ name: 'move', does: 'drive where it was told' }],
  position: [70, 44],
  heading: 0,
  views: [],
  holdsAt: 'rover-1',
};

function deps(calls: { name: string; args: Record<string, unknown> }[]): McpDeps {
  return {
    list: async () => [TOOL],
    entities: async () => [ENTITY],
    call: async (name, args) => {
      calls.push({ name, args });
      return name === 'rover-1__move' ? { text: 'FACT rover-1/position' } : { text: 'no such machine', isError: true };
    },
  };
}

test('a handshake names the protocol, the tools, and the resources this build serves', async () => {
  const said = await handle({ jsonrpc: '2.0', id: 1, method: 'initialize', params: {} }, deps([]));
  expect(said).toEqual({
    jsonrpc: '2.0',
    id: 1,
    result: {
      protocolVersion: '2024-11-05',
      capabilities: { tools: {}, resources: { subscribe: true } },
      serverInfo: { name: 'kletos-space', version: '0.1.0' },
    },
  });
});

test('the catalogue is the sim catalogue, renamed to the schema a client reads', async () => {
  const said = await handle({ jsonrpc: '2.0', id: 2, method: 'tools/list' }, deps([]));
  expect(said?.result).toEqual({
    tools: [{ name: TOOL.name, description: TOOL.description, inputSchema: TOOL.input }],
  });
});

test('a call reaches the machine under its own name, and its reading comes back as text', async () => {
  const calls: { name: string; args: Record<string, unknown> }[] = [];
  const said = await handle(
    {
      jsonrpc: '2.0',
      id: 3,
      method: 'tools/call',
      params: { name: 'rover-1__move', arguments: { to: 'gate-1' } },
    },
    deps(calls),
  );
  expect(calls).toEqual([{ name: 'rover-1__move', args: { to: 'gate-1' } }]);
  expect(said?.result).toEqual({ content: [{ type: 'text', text: 'FACT rover-1/position' }] });
});

test('a refused call is a result with the error flag, which is what a client shows', async () => {
  const said = await handle(
    { jsonrpc: '2.0', id: 4, method: 'tools/call', params: { name: 'rover-1__jump', arguments: {} } },
    deps([]),
  );
  expect(said?.result).toEqual({ content: [{ type: 'text', text: 'no such machine' }], isError: true });
});

test('every entity is a resource a client can list and read whole', async () => {
  const listed = await handle({ jsonrpc: '2.0', id: 5, method: 'resources/list' }, deps([]));
  expect(listed?.result).toEqual({
    resources: [
      {
        uri: resourceOf('rover-1'),
        name: 'rover-1',
        description: 'wheel, ready',
        mimeType: 'application/json',
      },
    ],
  });
  const read = await handle(
    { jsonrpc: '2.0', id: 6, method: 'resources/read', params: { uri: resourceOf('rover-1') } },
    deps([]),
  );
  expect(read?.result).toEqual({
    contents: [{ uri: resourceOf('rover-1'), mimeType: 'application/json', text: JSON.stringify(ENTITY) }],
  });
  expect(memberOf(resourceOf('rover-1'))).toBe('rover-1');
});

test('a subscription is kept for the entity it names and a name outside the space is refused', async () => {
  const held: string[] = [];
  const base = deps([]);
  const said = await handle(
    { jsonrpc: '2.0', id: 7, method: 'resources/subscribe', params: { uri: resourceOf('rover-1') } },
    {
      ...base,
      subscribe: (uri) => held.push(uri),
      unsubscribe: (uri) => held.splice(held.indexOf(uri), 1),
    },
  );
  expect(said?.result).toEqual({});
  expect(held).toEqual([resourceOf('rover-1')]);
  const wrong = await handle(
    { jsonrpc: '2.0', id: 8, method: 'resources/subscribe', params: { uri: 'kletos://elsewhere/entity/rover-1' } },
    base,
  );
  expect(wrong?.error?.code).toBe(-32602);
});

test('a notification is not answered, and an unknown method is the protocol error', async () => {
  expect(await handle({ jsonrpc: '2.0', method: 'notifications/initialized' }, deps([]))).toBeNull();
  expect(await handle({ jsonrpc: '2.0', id: 9, method: 'no/such' }, deps([]))).toEqual({
    jsonrpc: '2.0',
    id: 9,
    error: { code: -32601, message: 'no method no/such' },
  });
  expect(await handle({ jsonrpc: '2.0', id: 10, method: 'tools/call', params: {} }, deps([]))).toEqual({
    jsonrpc: '2.0',
    id: 10,
    error: { code: -32602, message: 'a call names a tool' },
  });
});
