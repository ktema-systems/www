#!/usr/bin/env node
// The corpus as Space reads it: what the volume holds, by subject.
//
// The viewer holds no measurement and names no subject of its own. It reads the site's committed export snapshot
// (`hub/src/data/corpus.json`) and the site's own documents under `hub/src/posts` and `hub/src/further`, and writes
// the list the corpus board draws. `CORPUS_SOURCE` names another export, a directory holding `corpus.json` or the
// file itself.

import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const SITE = resolve(ROOT, '..');
const SNAPSHOT = join(SITE, 'hub', 'src', 'data', 'corpus.json');
const DOC_DIRS = [join(SITE, 'hub', 'src', 'posts'), join(SITE, 'hub', 'src', 'further')];

/** The export this run reads, the site snapshot unless another was named. */
function exportFile() {
  const named = process.env.CORPUS_SOURCE;
  if (!named) return SNAPSHOT;
  if (existsSync(join(named, 'corpus.json'))) return join(named, 'corpus.json');
  if (existsSync(named)) return named;
  console.error(`${named} is not there: set CORPUS_SOURCE to an export or a directory holding corpus.json`);
  process.exit(1);
}

/** The kinds of work a page is, which a reader sees as one tag per entry. */
function categoryOf(kind, demonstration, planned) {
  if (demonstration !== undefined) return 'demonstration';
  if (kind === 'bench') return 'bench';
  if (kind === 'planned' || kind === undefined || planned) return 'planned';
  return 'demonstration';
}

/** The category a subject's records state: a bench activity is a measurement, and anything else is a demonstration. */
function categoryOfActivity(activity) {
  return activity === 'bench' ? 'bench' : 'demonstration';
}

/** The list the export declares, grouped by the subject a record is about. */
function assemble(exported) {
  const subjects = new Map();
  for (const record of exported.records ?? []) {
    const held = subjects.get(record.subject) ?? {
      id: record.subject,
      activity: record.activity,
      category: categoryOfActivity(record.activity),
      claim: record.claim,
      revision: record.revision,
      created: record.created,
      class: record.class,
      records: [],
      planned: true,
      ...(record.object ? { object: record.object } : {}),
    };
    held.records.push(record.key);
    if (!record.ext?.planned) held.planned = false;
    if (record.created > held.created) {
      held.claim = record.claim;
      held.revision = record.revision;
      held.created = record.created;
      held.class = record.class;
      held.activity = record.activity;
      if (record.object) held.object = record.object;
    }
    subjects.set(record.subject, held);
  }
  return `${JSON.stringify(
    {
      format: 'corpus/0.2',
      generated: 'tools/corpus.mjs from the export',
      claims: exported.claims ?? {},
      subjects: [...subjects.values()]
        .filter((held) => !held.planned)
        .sort((a, b) => a.id.localeCompare(b.id)),
      plans: [...subjects.values()]
        .filter((held) => held.planned)
        .map((held) => ({
          id: held.id,
          claim: held.claim,
          revision: held.revision,
          created: held.created,
          records: held.records,
        }))
        .sort((a, b) => a.id.localeCompare(b.id)),
    },
    null,
    2,
  )}\n`;
}

/** A document's frontmatter fields, flat: a top-level key or a `ktma:` key at two spaces. */
function frontmatter(text) {
  const lines = text.split('\n');
  if (lines[0] !== '---') return {};
  let end = 1;
  while (end < lines.length && lines[end] !== '---') end += 1;
  const fields = {};
  for (let at = 1; at < end; at += 1) {
    const match = /^(?:\s{2})?([A-Za-z_]+):\s*(.*)$/.exec(lines[at]);
    if (!match) continue;
    const [, key, rest] = match;
    let value = rest.trim();
    if (value.startsWith('>') || value.startsWith('|')) {
      const parts = [];
      while (at + 1 < end && /^\s{4,}\S/.test(lines[at + 1])) parts.push(lines[(at += 1)].trim());
      value = parts.join(' ');
    } else {
      value = value.replace(/^"(.*)"$/, '$1').replace(/^'(.*)'$/, '$1');
    }
    fields[key] = value;
  }
  return fields;
}

/**
 * The documents the site carries, as the list a viewer that did not answer is shown by.
 *
 * A document's title and kind are its own frontmatter, and its id is its path without the extension. The body is not
 * taken, because the board opens the page where the hub rendered it rather than drawing a second one.
 */
function documents(exported) {
  const digest = exported.digest ?? '';
  const held = [];
  for (const docs of DOC_DIRS) {
    if (!existsSync(docs)) continue;
    const walk = (directory) => {
      for (const entry of readdirSync(directory, { withFileTypes: true })) {
        const path = join(directory, entry.name);
        if (entry.isDirectory()) {
          walk(path);
          continue;
        }
        if (!entry.isFile() || !entry.name.endsWith('.md')) continue;
        const id = relative(docs, path).replace(/\.md$/, '');
        const fields = frontmatter(readFileSync(path, 'utf8'));
        held.push({
          id,
          title: fields.title ?? id,
          category: categoryOf(fields.kind, fields.demonstration, false),
        });
      }
    };
    walk(docs);
  }
  held.sort((a, b) => a.id.localeCompare(b.id));
  return `${JSON.stringify(
    {
      note: 'Generated by tools/corpus.mjs from the export and the site documents. Do not edit.',
      digest,
      documents: held,
    },
    null,
    2,
  )}\n`;
}

const source = exportFile();
const exported = JSON.parse(readFileSync(source, 'utf8'));
const index = assemble(exported);
const documentsModule = documents(exported);

if (process.argv.includes('--check')) {
  for (const [path, expected] of [
    ['corpus/index.json', index],
    ['src/corpus/docs.json', documentsModule],
  ]) {
    const file = join(ROOT, path);
    if ((existsSync(file) ? readFileSync(file, 'utf8') : '') !== expected) {
      console.error(`${path} is not what the snapshot and documents say: run \`node tools/corpus.mjs\``);
      process.exit(1);
    }
  }
  console.log('corpus/index.json and src/corpus/docs.json match the snapshot and documents');
} else {
  mkdirSync(join(ROOT, 'corpus'), { recursive: true });
  mkdirSync(join(ROOT, 'src', 'corpus'), { recursive: true });
  writeFileSync(join(ROOT, 'src', 'corpus', 'docs.json'), documentsModule);
  writeFileSync(join(ROOT, 'corpus', 'index.json'), index);
  console.log(
    `corpus: ${JSON.parse(index).subjects.length} subject(s), ${JSON.parse(documentsModule).documents.length} document(s), read from ${source}`,
  );
}
