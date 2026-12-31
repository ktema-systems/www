#!/usr/bin/env node
// Collect the provider documents that declare planned demonstrations into the corpus intent inventory.
//
// A document under `hub/src/further` is the provider's declaration of an intent: the file name is its id,
// `ktma.shows` is its claim, and `ktma.id` is the subject a record would have. Space and the corpus read the
// exported inventory and do not decide which work is an intent.

import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DOCS = join(ROOT, 'hub', 'src', 'further');

/** A document's frontmatter, flat: a top-level key or a `ktma:` key at two spaces. */
function frontmatter(text) {
  const lines = text.split('\n');
  if (lines[0] !== '---') return {};
  let end = 1;
  while (end < lines.length && lines[end] !== '---') end += 1;
  const fields = {};
  for (let line = 1; line < end; line += 1) {
    const match = /^(?:\s{2})?([A-Za-z_]+):\s*(.*)$/.exec(lines[line]);
    if (!match) continue;
    const [, key, rest] = match;
    let value = rest.trim();
    if (value.startsWith('>') || value.startsWith('|')) {
      const parts = [];
      while (line + 1 < end && /^\s{4,}\S/.test(lines[line + 1])) parts.push(lines[(line += 1)].trim());
      value = parts.join(' ');
    } else {
      value = value.replace(/^"(.*)"$/, '$1').replace(/^'(.*)'$/, '$1');
    }
    fields[key] = value;
  }
  return fields;
}

/** A YAML flow list, as the frontmatter writes products and platforms. */
function listOf(value) {
  if (!value) return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return value
      .trim()
      .replace(/^\[|\]$/g, '')
      .split(',')
      .map((item) => item.trim().replace(/^["']|["']$/g, ''))
      .filter(Boolean);
  }
}

export function collect() {
  if (!existsSync(DOCS)) return [];
  const intents = [];
  for (const file of readdirSync(DOCS).filter((name) => name.endsWith('.md')).sort()) {
    const path = join(DOCS, file);
    const fields = frontmatter(readFileSync(path, 'utf8'));
    const id = file.replace(/\.md$/, '');
    const claim = fields.shows ?? fields.claim;
    if (!claim) {
      console.error(`intents: ${relative(ROOT, path)} states no claim or shows; the intent is left out`);
      process.exit(1);
    }
    const intent = {
      id,
      title: fields.title ?? id,
      claim,
      awaits: fields.id ?? id,
    };
    if (fields.line) intent.line = fields.line;
    intent.products = listOf(fields.products);
    intent.platforms = listOf(fields.platforms);
    intents.push(intent);
  }
  return intents.sort((a, b) => a.id.localeCompare(b.id));
}

function main() {
  const args = process.argv.slice(2);
  const at = args.indexOf('--out');
  const out = at >= 0
    ? resolve(args[at + 1] ?? '')
    : resolve(ROOT, process.env.KTEMA_DIR ?? '../ktema', 'corpus', 'intents.json');
  if (at >= 0 && !args[at + 1]) {
    console.error('intents: --out needs a file');
    process.exit(2);
  }
  const intents = collect();
  const text = `${JSON.stringify(
    {
      format: 'corpus-intents/0.1',
      note: 'Planned demonstrations, declared as intents and never landed as records. Each intent names the subject a record would have in awaits.',
      intents,
    },
    null,
    2,
  )}\n`;
  writeFileSync(out, text);
  console.log(`intents: collected ${intents.length} intent(s) from ${relative(ROOT, DOCS)} into ${out}`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) main();
