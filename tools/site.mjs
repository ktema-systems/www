// The corpus hub and Space commands.
//
//   npm run corpus:sync    run the ktema export, copy it into the site snapshot, regenerate Space
//   npm run corpus:check   verify the committed snapshot and Space against it
//   npm run intents:sync   refresh the intent inventory in the snapshot from the hub documents
//   npm run space:sync     regenerate Space from the committed snapshot and documents
//   npm run version:sync   update the release version in the snapshot from ktema's core identity
//   npm run space:build    build Space from the committed snapshot
//   npm run package:sync   refresh the release bundle snapshot from the ktema build
//
// This repository renders. It checks out no product, runs no daemon, and collects no evidence: the snapshot under
// `hub/src/data/` is committed, and CI builds from the same bytes a local preview serves. A sync is the one step that
// reads the sibling ktema checkout, and it updates the snapshot before building.
//
// run.sh is the one local serve and deploy path. This file never starts a server or publishes.
//
// Environment, all optional:
//   KTEMA_DIR       the ktema checkout for a sync (default ../ktema)
//   CORPUS_SOURCE   an export directory beside this checkout, instead of running ktema's export

import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { collect as collectIntents } from './intents.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const VIEWER = join(ROOT, 'space');
// The board Space draws. Delta is the viewer stack and this board is its first customer's corpus, so a build of
// the viewer names it rather than shipping whatever the cockpit opens with by default.
const VIEW_BOARD = process.env.VIEW_BOARD ?? 'corpus';
/**
 * What the cockpit build is told to draw.
 *
 * The board names the projects and the brand the window goes by, and both travel as the environment rather than as edits
 * to the application: a deployment is a board's, so a build that named one and not the other would draw the corpus under
 * the deployment's name.
 */
const boardEnv = (delta) => {
  const declared = JSON.parse(readFileSync(join(delta, 'projects', `${VIEW_BOARD}.board.json`), 'utf8'));
  return {
    ...process.env,
    DELTA_BOARD: `projects/${VIEW_BOARD}.json`,
    ...(typeof declared.brand === 'string' && declared.brand.trim() ? { DELTA_BRAND: declared.brand } : {}),
  };
};

const say = (line) => process.stdout.write(`site: ${line}\n`);

const fail = (line) => {
  process.stderr.write(`site: ${line}\n`);
  process.exit(1);
};

/** Runs a command to completion, or stops the run with the reason it could not start. */
function exec(command, args, options) {
  const result = spawnSync(command, args, options);
  if (result.error) fail(`${command} did not run: ${result.error.message}`);
  return result.status ?? 1;
}


/** The digest the document states, and the one its bytes give with that field blank. */
function documentDigest(file) {
  const text = readFileSync(file, 'utf8');
  const declared = JSON.parse(text).digest ?? '';
  const blank = text.replace(`"digest": "${declared}"`, '"digest": ""');
  return { declared, now: `sha256:${sha256(Buffer.from(blank))}` };
}

/** The sha256 of bytes, in the form `shasum -a 256` writes. */
function sha256(bytes) {
  return createHash('sha256').update(bytes).digest('hex');
}

/**
 * The files the hub and the viewer are drawn from, as the pairs the export owns.
 *
 * A pair is the corpus's own name and the file the site imports. Keeping the two names in one list is what lets the
 * check, the sync, and a reader of this file agree about which copies are copies.
 */
function pairs() {
  return [['corpus.json', 'hub/src/data/corpus.json']];
}

/** The export a sync copies from, the named directory or the sibling ktema checkout's build. */
function sourceOf() {
  const named = process.env.CORPUS_SOURCE ?? join(resolve(ROOT, process.env.KTEMA_DIR ?? '../ktema'), '.build/corpus/export');
  const local = resolve(ROOT, named);
  if (!existsSync(join(local, 'corpus.json'))) {
    fail(`${local} is not an export: set KTEMA_DIR to the ktema checkout, or CORPUS_SOURCE to an export directory`);
  }
  return local;
}

/** An export names a clean commit, not a dirty tree whose delta has no revision of its own. */
function assertCleanRevision(file) {
  const document = JSON.parse(readFileSync(file, 'utf8'));
  const revision = document.revision;
  if (typeof revision !== 'string' || !revision.trim()) fail(`${file} states no revision`);
  if (revision.endsWith('+')) {
    fail(`${file} was exported from a dirty ktema tree (${revision}): commit the ktema changes and export again`);
  }
}

/** The export the snapshot was copied from, checked against its digest before anything is written. */
function source() {
  const from = sourceOf();
  const file = join(from, 'corpus.json');
  const { declared, now } = documentDigest(file);
  if (!declared) fail(`${file} states no digest`);
  if (now !== declared) {
    fail(`${from} does not match its digest: ${declared.slice(0, 12)}, and its contents digest to ${now.slice(0, 12)}`);
  }
  assertCleanRevision(file);
  say(`corpus: the source matches its digest (${declared.slice(0, 12)})`);
  return from;
}

/** The identity ktema's content closure gives the release: the value its corpus export states as `version`. */
function coreVersion() {
  const ktema = resolve(ROOT, process.env.KTEMA_DIR ?? '../ktema');
  const script = join(ktema, 'scripts', 'core-digest.py');
  if (!existsSync(script)) fail(`no core identity script at ${script}: set KTEMA_DIR to the ktema checkout`);
  const result = spawnSync(script, ['--short', '16'], { cwd: ktema, encoding: 'utf8' });
  if (result.error) fail(`core-digest.py did not run: ${result.error.message}`);
  if (result.status !== 0) fail(`core-digest.py failed: ${(result.stderr ?? '').trim()}`);
  const core = result.stdout.trim();
  if (!/^[0-9a-f]{16}$/.test(core)) fail(`core-digest.py printed '${core}', not a 16-digit identity`);
  return core;
}

/** Write the snapshot with its digest recomputed over the bytes the file now holds. */
function writeSnapshot(document) {
  document.digest = '';
  const blank = `${JSON.stringify(document, null, 2)}\n`;
  document.digest = `sha256:${sha256(Buffer.from(blank))}`;
  writeFileSync(join(ROOT, 'hub/src/data/corpus.json'), `${JSON.stringify(document, null, 2)}\n`);
}

/** JSON with object keys sorted, so two values compare by content rather than key order. */
function canonical(value) {
  return JSON.stringify(value, (key, item) =>
    item && typeof item === 'object' && !Array.isArray(item)
      ? Object.fromEntries(Object.keys(item).sort().map((name) => [name, item[name]]))
      : item,
  );
}

/** Write the core identity into the corpus snapshot, so the release page reads it from one file. */
function updateVersion() {
  const file = join(ROOT, 'hub/src/data/corpus.json');
  const core = coreVersion();
  const document = JSON.parse(readFileSync(file, 'utf8'));
  if (document.version === core) {
    say(`version: ${core} is current`);
    return;
  }
  const previous = document.version ?? 'none';
  document.version = core;
  writeSnapshot(document);
  say(`version: ${previous} -> ${core}`);
}

/** Copy the export into the committed snapshot. */
function corpus() {
  const exported = source();
  for (const [from, to] of pairs()) {
    const file = join(exported, from);
    if (!existsSync(file)) fail(`${file} is not there: the export must carry corpus.json`);
    copyFileSync(file, join(ROOT, to));
    say(`corpus: ${from} -> ${to}`);
  }
}

/** Regenerate the viewer's list, documents, board, and project folders from the snapshot and the site documents. */
function viewer() {
  for (const script of [
    ['tools/corpus.mjs'],
    ['tools/corpus-board.mjs'],
    ['tools/board.mjs', '--set', 'corpus'],
  ]) {
    if (exec('node', script, { cwd: VIEWER, stdio: 'inherit' }) !== 0) {
      fail(`Space did not regenerate: ${script.join(' ')}`);
    }
  }
}

/**
 * Run the ktema export and materialize its output into this repository.
 *
 * This is the one local step that reaches outside this repository. Every later step, locally and in CI, reads the
 * snapshot this wrote, so the served page, the built page, and the deployed page are the same bytes.
 */
function sync() {
  const ktema = resolve(ROOT, process.env.KTEMA_DIR ?? '../ktema');
  if (!process.env.CORPUS_SOURCE) {
    const exporter = join(ktema, 'corpus/assembly/export.sh');
    if (!existsSync(exporter)) fail(`no ktema checkout at ${ktema}: set KTEMA_DIR, or CORPUS_SOURCE to an export`);
    const status = spawnSync('git', ['-C', ktema, 'status', '--porcelain', '--untracked-files=no'], { encoding: 'utf8' });
    if (status.error) fail(`git could not read ${ktema}: ${status.error.message}`);
    if (status.status !== 0) fail(`git could not read ${ktema}: ${(status.stderr ?? '').trim()}`);
    if (status.stdout.trim()) fail(`the ktema checkout at ${ktema} has changes: commit or discard them before syncing`);
    say('collecting intents from the hub documents');
    if (
      exec(process.execPath, [join(ROOT, 'tools', 'intents.mjs'), '--out', join(ktema, 'corpus', 'intents.json')], {
        cwd: ROOT,
        stdio: 'inherit',
      }) !== 0
    ) {
      fail('the intent inventory did not collect');
    }
    say('exporting ktema');
    if (exec('bash', [exporter], { cwd: ktema, stdio: 'inherit' }) !== 0) fail('the ktema export did not finish');
  }
  corpus();
  if (!process.env.CORPUS_SOURCE) updateVersion();
  viewer();
  check();
}

/** Whether the snapshot's intent inventory is the one the hub documents declare. */
function checkIntents(document) {
  const expected = collectIntents();
  const held = document.intents ?? [];
  const heldById = new Map(held.map((intent) => [intent.id, intent]));
  const expectedById = new Map(expected.map((intent) => [intent.id, intent]));
  const missing = [...expectedById.keys()].filter((id) => !heldById.has(id));
  const extra = [...heldById.keys()].filter((id) => !expectedById.has(id));
  const changed = [...expectedById.keys()].filter(
    (id) => heldById.has(id) && canonical(heldById.get(id)) !== canonical(expectedById.get(id)),
  );
  if (missing.length || extra.length || changed.length) {
    const detail = [
      missing.length ? `missing ${missing.join(', ')}` : '',
      extra.length ? `extra ${extra.join(', ')}` : '',
      changed.length ? `changed ${changed.join(', ')}` : '',
    ]
      .filter(Boolean)
      .join('; ');
    fail(`the snapshot intent inventory is not what hub/src/further declares (${detail}): run npm run intents:sync`);
  }
  say(`corpus: the snapshot carries the ${expected.length} intent(s) the documents declare`);
}

/**
 * Whether the committed snapshot is intact and the viewer was generated from it.
 *
 * No external checkout is needed: the digest is over the file's own bytes, and the viewer's generated files are checked
 * against the same snapshot. This is what CI runs before a build.
 */
function check() {
  const file = join(ROOT, 'hub/src/data/corpus.json');
  if (!existsSync(file)) fail(`${file} is not there: run npm run corpus:sync`);
  const { declared, now } = documentDigest(file);
  if (!declared) fail(`${file} states no digest`);
  if (now !== declared) {
    fail(`${file} does not match its digest: ${declared.slice(0, 12)}, and its contents digest to ${now.slice(0, 12)}`);
  }
  assertCleanRevision(file);
  say(`corpus: the snapshot matches its digest (${declared.slice(0, 12)})`);
  checkIntents(JSON.parse(readFileSync(file, 'utf8')));
  for (const script of [
    ['tools/corpus.mjs', '--check'],
    ['tools/corpus-board.mjs', '--check'],
    ['tools/board.mjs', '--set', 'corpus', '--check'],
  ]) {
    if (exec('node', script, { cwd: VIEWER, stdio: 'inherit' }) !== 0) {
      fail(`Space is not the snapshot or the hub documents: run npm run space:sync`);
    }
  }
  say('corpus: the hub and Space are the snapshot');
}

/** Refresh the snapshot's intent inventory from the hub documents, regenerate Space, and check both. */
function intentsSync() {
  const file = join(ROOT, 'hub/src/data/corpus.json');
  if (!existsSync(file)) fail(`${file} is not there: run npm run corpus:sync`);
  const document = JSON.parse(readFileSync(file, 'utf8'));
  const expected = collectIntents();
  if (canonical(document.intents ?? []) === canonical(expected)) {
    say(`intents: the ${expected.length} intent(s) are current`);
  } else {
    const previous = (document.intents ?? []).length;
    document.intents = expected;
    writeSnapshot(document);
    say(`intents: ${previous} -> ${expected.length} entries from hub/src/further`);
  }
  viewer();
  check();
}

/** Regenerate Space from the committed snapshot and documents, then check both. */
function spaceSync() {
  viewer();
  check();
}

/** Copy the named export into the snapshot, regenerate Space, and check both. */
function take() {
  corpus();
  viewer();
  check();
}

/** Refresh only the release version from ktema's core identity, then regenerate Space and check both. */
function version() {
  updateVersion();
  viewer();
  check();
}

/** Build Space from the committed snapshot. */
function viewerBuild() {
  say('building Space');
  if (exec('npm', ['run', 'build'], { cwd: VIEWER, stdio: 'inherit', env: boardEnv(VIEWER) }) !== 0) {
    fail('Space did not build');
  }
}

const mode = process.argv[2] ?? '';

if (mode === 'sync') {
  sync();
} else if (mode === 'corpus') {
  corpus();
} else if (mode === 'viewer') {
  viewer();
} else if (mode === 'viewer-build') {
  viewerBuild();
} else if (mode === 'intents') {
  intentsSync();
} else if (mode === 'space') {
  spaceSync();
} else if (mode === 'take') {
  take();
} else if (mode === 'version') {
  version();
} else if (mode === 'check') {
  check();
} else {
  fail(`unknown command '${mode}': use sync, corpus, viewer, viewer-build, intents, space, take, version, or check`);
}
