// The space's tools, published in the shape a model calls and read back as the turns a room runs.
//
// This is the seam the console's sentence crosses before anything moves. Every command a machine answers is published
// once, with the name a call uses, what it does in words, and the arguments it takes; a model is given that list, calls
// one by name, and the answer is read back into the same mark a person's line is read into (`tools/coordination`). The
// deterministic reader and the model are therefore two ways of choosing the same call, and the room runs one kind of
// thing.
//
// A tool is named `unit__tool` because a model's tool names are letters, digits, underscores and dashes: the unit and
// the command are joined with a separator the provider accepts, and are split apart again here. The alternative, a flat
// list of command names, cannot say which of two units answering the same command was meant.
//
// Nothing here reaches the network by itself. `planByModel` is handed a configuration and returns null on any failure,
// so an unreachable model is a line read by the deterministic reader rather than a turn that is never answered.

import { markOf, type PlanTurn, type PlanUnit } from './coordination';

/** The separator between a unit and one of its commands in a tool name. */
export const TOOL_SEAM = '__';

/** One thing a machine can be asked, as a model is told it. */
export interface ToolSpec {
  name: string;
  description: string;
  input: {
    type: 'object';
    properties: Record<string, { type: 'string' | 'number'; description: string }>;
    required?: string[];
  };
}

/** What a model endpoint needs to be called: an OpenAI-compatible base URL, a model, and optionally a key. */
export interface ModelConfig {
  url: string;
  model: string;
  key?: string;
}

/**
 * Every command of every unit, as a tool.
 *
 * Only the tools that stand in the open are published: a unit is named by the space, and a command that acts on no part
 * was refused when the device was read, so a call this list names is one the room can run.
 */
export function catalogueOf(units: PlanUnit[]): ToolSpec[] {
  const out: ToolSpec[] = [];
  for (const unit of units) {
    for (const command of unit.commands) {
      const moving = unit.moving?.includes(command.tool) ?? false;
      out.push({
        name: `${unit.id}${TOOL_SEAM}${command.tool}`,
        description:
          `${unit.id} (${unit.kind}) runs ${command.tool}: ${command.words.join(', ')}.` +
          (moving ? ` Ask it to ${command.tool} with a destination unit or a step.` : ''),
        input: {
          type: 'object',
          properties: moving
            ? {
                to: { type: 'string', description: 'the unit to go to, by its name in the space' },
                dx: { type: 'number', description: 'how far to move east, in place units; negative is west' },
                dy: { type: 'number', description: 'how far to move north, in place units; negative is south' },
              }
            : {},
        },
      });
    }
  }
  return out;
}

/** The one line a model is given beside the tools. */
export const PLANNER_PROMPT =
  'You command the machines of one space. Each tool is a machine and a command, named machine__command. ' +
  'Call the tools the request asks for, one call per machine at most. A moving tool takes to=<unit> or dx/dy. ' +
  'Do not answer in prose; if the request names no machine and no movement, call nothing.';

/**
 * The turns a model chose, read out of an OpenAI-compatible tool-calling reply.
 *
 * A call the tool list does not contain is dropped rather than run: a model's invented tool is not a command of any
 * machine, and running a near match would move a unit the request did not name. Arguments are kept scalar, because the
 * mark a device reads is `key=value`.
 */
export function turnsOf(answer: unknown, units: PlanUnit[]): PlanTurn[] {
  const calls = (answer as { choices?: { message?: { tool_calls?: unknown[] } }[] })?.choices?.[0]?.message?.tool_calls;
  if (!Array.isArray(calls)) return [];
  const out: PlanTurn[] = [];
  for (const raw of calls) {
    const call = raw as { function?: { name?: unknown; arguments?: unknown } };
    const name = typeof call.function?.name === 'string' ? call.function.name : '';
    const seam = name.indexOf(TOOL_SEAM);
    if (seam <= 0) continue;
    const unit = units.find((each) => each.id === name.slice(0, seam));
    const tool = name.slice(seam + TOOL_SEAM.length);
    if (!unit || !unit.commands.some((each) => each.tool === tool)) continue;
    if (out.some((turn) => turn.agent === unit.id)) continue;
    let args: Record<string, string> = {};
    try {
      const given = typeof call.function?.arguments === 'string' ? JSON.parse(call.function.arguments) : {};
      for (const [key, value] of Object.entries(given as Record<string, unknown>)) {
        if (typeof value === 'string' || typeof value === 'number') args[key] = String(value);
      }
    } catch {
      args = {};
    }
    const moving = unit.moving?.includes(tool) ?? false;
    out.push({ agent: unit.id, line: markOf(tool, moving ? args : {}) });
  }
  return out;
}

/**
 * The turns a model chooses for a line, or null when no model answered.
 *
 * A failure of any kind is null and not an exception: the console's line must still be read, and a model that is down is
 * the same as a model that was never configured. The four seconds are the turn's own patience, not the provider's.
 */
export async function planByModel(
  text: string,
  units: PlanUnit[],
  config: ModelConfig,
): Promise<PlanTurn[] | null> {
  if (!config.url || !config.model) return null;
  const endpoint = `${config.url.replace(/\/+$/, '')}/chat/completions`;
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      ...(config.key ? { authorization: `Bearer ${config.key}` } : {}),
    },
    body: JSON.stringify({
      model: config.model,
      messages: [
        { role: 'system', content: PLANNER_PROMPT },
        { role: 'user', content: text },
      ],
      tools: catalogueOf(units).map((spec) => ({
        type: 'function',
        function: { name: spec.name, description: spec.description, parameters: spec.input },
      })),
      tool_choice: 'auto',
    }),
    signal: AbortSignal.timeout(4000),
  });
  if (!response.ok) return null;
  return turnsOf(await response.json(), units);
}
