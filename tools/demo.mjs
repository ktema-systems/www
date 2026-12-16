// The corpus hub and Corpus Space viewer commands.
//
//   npm run corpus:sync    run the ktema export, copy it into the site snapshot, regenerate the viewer
//   npm run corpus:check   verify the committed snapshot and the viewer against it
//   npm run viewer         build Corpus Space from the committed snapshot
//   npm run corpus:publish build and publish the hub and the viewer to their Pages projects
//   npm run demo           the hub beside the viewer, both started and stopped together
//
// This repository renders. It checks out no product, runs no daemon, and collects no evidence: the snapshot under
// `demo/src/data/` is committed, and CI builds from the same bytes a local preview serves. A sync is the one step that
// reads the sibling ktema checkout, and it updates the snapshot before building.
//
// Environment, all optional:
//   KTEMA_DIR       the ktema checkout for a sync (default ../ktema)
//   CORPUS_SOURCE   an export directory beside this checkout, instead of running ktema's export
//   CENTER_PORT     the hub's port on this host (4321)
//   DELTA_PORT      the viewer's port on this host (5276)
//   CENTER_PAGES_PROJECT, DELTA_PAGES_PROJECT  the Pages projects the publish targets

import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const VIEWER = join(ROOT, 'corpus');
// The board Corpus Space draws. Delta is the viewer stack and this board is its first customer's corpus, so a build of
// the viewer names it rather than shipping whatever the cockpit opens with by default.
const VIEW_BOARD = process.env.VIEW_BOARD ?? 'corpus';
/**
 * What the cockpit build is told to draw.
 *
 * The board names the projects and the brand the window goes by, and both travel as the environment rather than as edits
 * to the application: a deployment is a board's, so a build that named one and not the other would draw the corpus under
 * the demonstration's name.
 */
const boardEnv = (delta) => {
  const declared = JSON.parse(readFileSync(join(delta, 'projects', `${VIEW_BOARD}.board.json`), 'utf8'));
  return {
    ...process.env,
    DELTA_BOARD: `projects/${VIEW_BOARD}.json`,
    ...(typeof declared.brand === 'string' && declared.brand.trim() ? { DELTA_BRAND: declared.brand } : {}),
  };
};

const say = (line) => process.stdout.write(`demo: ${line}\n`);

const fail = (line) => {
  process.stderr.write(`demo: ${line}\n`);
  process.exit(1);
};

/** Runs a command to completion, or stops the run with the reason it could not start. */
function exec(command, args, options) {
  const result = spawnSync(command, args, options);
  if (result.error) fail(`${command} did not run: ${result.error.message}`);
  return result.status ?? 1;
}

/** Waits until an address answers, so the hub is not opened on a frame with nothing behind it. */
async function answered(url, tries = 40) {
  for (let attempt = 0; attempt < tries; attempt += 1) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(1500) });
      if (response.ok) return;
    } catch {
      // The server is still starting. The last attempt is what reports the failure.
    }
    await new Promise((done) => setTimeout(done, 250));
  }
  fail(`the viewer did not answer on ${url}`);
}

async function run() {
  const centerPort = process.env.CENTER_PORT ?? '4321';
  const deltaPort = process.env.DELTA_PORT ?? '5276';
  const deltaDir = VIEWER;

  const astro = join(ROOT, 'node_modules/.bin/astro');
  if (!existsSync(astro)) fail('the hub is not installed here: run npm install');

  check();

  let deltaUrl = process.env.DELTA_URL?.replace(/\/$/, '');
  let cockpit = null;

  if (!deltaUrl) {
    const vite = join(deltaDir, 'node_modules/.bin/vite');
    if (!existsSync(vite)) fail(`the viewer is not installed here: run npm --prefix corpus install`);
    deltaUrl = `http://localhost:${deltaPort}`;

    if (process.env.DEMO_REBUILD === '1' || !existsSync(join(deltaDir, 'dist-demo/index.html'))) {
      say('building the viewer');
      if (exec('npm', ['run', 'build:demo'], { cwd: deltaDir, stdio: 'inherit', env: boardEnv(deltaDir) }) !== 0) {
        fail('the viewer did not build');
      }
    }

    say(`the viewer on ${deltaUrl}`);
    cockpit = spawn(vite, ['preview', '--port', deltaPort], {
      cwd: deltaDir,
      env: { ...process.env, DELTA_DEMO: '1' },
      stdio: 'inherit',
    });
    cockpit.on('error', (error) => fail(`the viewer did not start: ${error.message}`));
    await answered(deltaUrl);
  }

  say(`the hub on http://localhost:${centerPort}`);

  const center = spawn(astro, ['dev', '--root', 'demo', '--port', centerPort, '--force'], {
    cwd: ROOT,
    env: { ...process.env, PUBLIC_DELTA_URL: `${deltaUrl}/` },
    stdio: 'inherit',
  });
  center.on('error', (error) => fail(`the hub did not start: ${error.message}`));

  const stop = () => {
    cockpit?.kill('SIGTERM');
    center.kill('SIGTERM');
    process.exit(130);
  };
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);

  center.on('exit', (code) => {
    cockpit?.kill('SIGTERM');
    process.exit(code ?? 0);
  });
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
  return [
    ['corpus.json', 'demo/src/data/corpus.json'],
    ['index.json', 'demo/src/data/hub-index.json'],
  ];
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

/** The export the snapshot was copied from, checked against its digest before anything is written. */
function source() {
  const from = sourceOf();
  const file = join(from, 'corpus.json');
  const { declared, now } = documentDigest(file);
  if (!declared) fail(`${file} states no digest`);
  if (now !== declared) {
    fail(`${from} does not match its digest: ${declared.slice(0, 12)}, and its contents digest to ${now.slice(0, 12)}`);
  }
  say(`corpus: the source matches its digest (${declared.slice(0, 12)})`);
  return from;
}

/** Copy the export into the committed snapshot. */
function corpus() {
  const exported = source();
  for (const [from, to] of pairs()) {
    const file = join(exported, from);
    if (!existsSync(file)) fail(`${file} is not there: the export must carry corpus.json and index.json`);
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
      fail(`the viewer did not regenerate: ${script.join(' ')}`);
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
    say('exporting ktema');
    if (exec('bash', [exporter], { cwd: ktema, stdio: 'inherit' }) !== 0) fail('the ktema export did not finish');
  }
  corpus();
  viewer();
  if (existsSync(join(ktema, 'dist'))) {
    say('reading the release bundle');
    if (exec('node', ['tools/package.mjs'], { cwd: ROOT, env: { ...process.env, KTEMA_DIR: ktema }, stdio: 'inherit' }) !== 0) {
      fail('the release bundle could not be read');
    }
  }
  check();
}

/**
 * Whether the committed snapshot is intact and the viewer was generated from it.
 *
 * No external checkout is needed: the digest is over the file's own bytes, and the viewer's generated files are checked
 * against the same snapshot. This is what CI runs before a build.
 */
function check() {
  const file = join(ROOT, 'demo/src/data/corpus.json');
  if (!existsSync(file)) fail(`${file} is not there: run npm run corpus:sync`);
  const { declared, now } = documentDigest(file);
  if (!declared) fail(`${file} states no digest`);
  if (now !== declared) {
    fail(`${file} does not match its digest: ${declared.slice(0, 12)}, and its contents digest to ${now.slice(0, 12)}`);
  }
  const indexFile = join(ROOT, 'demo/src/data/hub-index.json');
  if (!existsSync(indexFile)) fail(`${indexFile} is not there: run npm run corpus:sync`);
  const index = JSON.parse(readFileSync(indexFile, 'utf8'));
  const digest = declared.replace(/^sha256:/, '');
  if (index.digest !== digest) {
    fail(`${indexFile} names ${index.digest}, and the corpus is ${digest}: run npm run corpus:sync`);
  }
  say(`corpus: the snapshot matches its digest (${declared.slice(0, 12)})`);
  for (const script of [
    ['tools/corpus.mjs', '--check'],
    ['tools/corpus-board.mjs', '--check'],
    ['tools/board.mjs', '--set', 'corpus', '--check'],
  ]) {
    if (exec('node', script, { cwd: VIEWER, stdio: 'inherit' }) !== 0) {
      fail(`the viewer is not the snapshot: run npm run corpus:sync`);
    }
  }
  say('corpus: the hub and the viewer are the snapshot');
}

/** Copy the named export into the snapshot, regenerate the viewer, and check both. */
function take() {
  corpus();
  viewer();
  check();
}

/** Build the viewer from the committed snapshot. */
function viewerBuild() {
  say('building the viewer');
  if (exec('npm', ['run', 'build:demo'], { cwd: VIEWER, stdio: 'inherit', env: boardEnv(VIEWER) }) !== 0) {
    fail('the viewer did not build');
  }
}

/** Build the hub and the viewer from the committed snapshot. */
function flow() {
  check();
  say('building the hub');
  if (exec('npm', ['run', 'build:demo'], { cwd: ROOT, stdio: 'inherit' }) !== 0) fail('the hub did not build');
  viewerBuild();
}

/** Build both and serve the hub as a preview. */
function show() {
  flow();
  if (!existsSync(join(ROOT, 'demo-dist', 'index.html'))) fail('demo-dist/index.html is missing');

  const port = process.env.CENTER_PORT ?? '4321';
  say(`serving http://localhost:${port}/ (Control-C stops it)`);
  const served = spawn('npm', ['run', 'preview:demo', '--', '--port', port], { cwd: ROOT, stdio: 'inherit' });
  for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => served.kill(signal));
  served.on('exit', (code) => process.exit(code ?? 0));
}

/**
 * Every address the viewer's board opens a window on, read from the board the build wrote.
 */
function windowsOf(projects) {
  const addresses = new Set();
  for (const entry of readdirSync(projects, { withFileTypes: true })) {
    if (!entry.isFile() || !entry.name.endsWith('.json')) continue;
    const declared = JSON.parse(readFileSync(join(projects, entry.name), 'utf8'));
    const held = Array.isArray(declared.projects) ? declared.projects : [declared];
    for (const project of held) {
      for (const resource of project.resources ?? []) {
        if (resource.kind !== 'place') continue;
        for (const unit of Object.values(resource.at?.units ?? {})) {
          for (const view of unit.views ?? []) {
            if (view.src && /^https?:\/\//.test(view.src)) addresses.add(view.src);
            if (view.poster && /^https?:\/\//.test(view.poster)) addresses.add(view.poster);
          }
        }
      }
    }
  }
  return [...addresses].sort();
}

/**
 * Whether every address the board opens a window on answers with the medium the board asked for.
 */
async function answers(address, tries = 3) {
  const wants = /\.(?:mp4|webm|mov|m4v)(?:[?#]|$)/i.test(address) ? 'video' : 'image';
  let why = '';
  for (let attempt = 0; attempt < tries; attempt += 1) {
    try {
      const response = await fetch(address, {
        headers: { range: 'bytes=0-0' },
        signal: AbortSignal.timeout(20000),
      });
      await response.body?.cancel().catch(() => {});
      const type = response.headers.get('content-type') ?? '';
      if (response.ok && type.startsWith(`${wants}/`)) return { address, ok: true, why: '' };
      return { address, ok: false, why: `HTTP ${response.status}, ${type || 'no content type'}` };
    } catch (error) {
      why = error instanceof Error ? error.message : String(error);
      if (attempt + 1 < tries) await new Promise((done) => setTimeout(done, 1000 * (attempt + 1)));
    }
  }
  return { address, ok: false, why: why || 'no answer' };
}

/** Refuse to publish a board whose windows point at addresses nothing serves. */
async function windowsAnswer(projects) {
  const addresses = windowsOf(projects);
  if (addresses.length === 0) return;
  say(`checking ${addresses.length} window address(es) the board opens`);
  const held = [];
  for (const address of addresses) held.push(await answers(address));
  const broken = held.filter((one) => !one.ok);
  if (broken.length === 0) {
    say('every window address serves its medium');
    return;
  }
  for (const one of broken) process.stderr.write(`demo: ${one.address} does not serve its medium (${one.why})\n`);
  fail('the board opens windows on addresses that serve nothing; publishing would ship them');
}

/** Build and publish the hub and the viewer from the committed snapshot. */
async function publish() {
  const sites = (process.env.CENTER_PAGES_PROJECT ?? 'ktema-corpus-hub').split(',');
  const viewerProject = process.env.DELTA_PAGES_PROJECT ?? 'ktema-corpus-viewer';

  check();

  if (exec('npx', ['--yes', 'wrangler@4', 'whoami'], { cwd: ROOT, stdio: 'ignore' }) !== 0) {
    fail('Wrangler is not logged in: run `npx wrangler@4 login`, or set CLOUDFLARE_API_TOKEN');
  }

  say('building the hub');
  if (exec('npm', ['run', 'build:demo'], { cwd: ROOT, stdio: 'inherit' }) !== 0) fail('the hub did not build');
  if (!existsSync(join(ROOT, 'demo-dist', 'index.html'))) fail('demo-dist/index.html is missing');

  const home = readFileSync(join(ROOT, 'demo-dist', 'index.html'), 'utf8');
  const posts = existsSync(join(ROOT, 'demo/src/posts')) ? join(ROOT, 'demo/src/posts') : null;
  const stated = posts
    ? readdirSync(posts)
        .filter((name) => name.endsWith('.md'))
        .some((name) => {
          const front = readFileSync(join(posts, name), 'utf8').split('\n---')[0];
          const kind = /^\s+kind:\s*"?([a-z]+)"?\s*$/m.exec(front)?.[1];
          const planned = kind === undefined || kind === 'planned';
          return planned && !/^\s+demonstration:/m.test(front);
        })
    : false;
  const hidden = /<section class="further" hidden>/.test(home);
  if (stated && hidden) fail('the corpus states a plan, and the home page hides the section it stands in');
  if (!stated && !hidden) fail('the corpus states no plan, and the home page draws an empty section of them');

  viewerBuild();
  const built = join(VIEWER, 'dist-demo');
  for (const need of ['index.html', '_redirects']) {
    if (!existsSync(join(built, need))) fail(`the viewer has no ${need} in its build`);
  }
  const drawn = join(built, 'projects', `${VIEW_BOARD}.json`);
  if (!existsSync(drawn)) fail(`the viewer build has no projects/${VIEW_BOARD}.json: it drew another board`);
  const shipped = JSON.parse(readFileSync(drawn, 'utf8'));
  if (!shipped.opens?.startsWith(VIEW_BOARD)) {
    fail(`the viewer build opens with ${shipped.opens} rather than a ${VIEW_BOARD} blackboard`);
  }

  await windowsAnswer(join(built, 'projects'));

  for (const site of sites) {
    say(`uploading demo-dist to Cloudflare Pages (${site})`);
    const uploaded = exec(
      'npx',
      ['--yes', 'wrangler@4', 'pages', 'deploy', 'demo-dist', `--project-name=${site}`, '--commit-dirty=true'],
      { cwd: ROOT, stdio: 'inherit' },
    );
    if (uploaded !== 0) fail(`the hub did not publish to ${site}`);
  }

  say(`uploading the viewer to Cloudflare Pages (${viewerProject})`);
  const second = exec(
    'npx',
    ['--yes', 'wrangler@4', 'pages', 'deploy', 'dist-demo', `--project-name=${viewerProject}`, '--commit-dirty=true'],
    { cwd: VIEWER, stdio: 'inherit' },
  );
  if (second !== 0) fail('the viewer did not publish');
}

/** The hub alone, for a deployment that publishes one surface. */
function deploy() {
  const project = process.env.CENTER_PAGES_PROJECT ?? 'ktema-corpus-hub';
  check();
  if (exec('npx', ['--yes', 'wrangler@4', 'whoami'], { cwd: ROOT, stdio: 'ignore' }) !== 0) {
    fail('Wrangler is not logged in: run `npx wrangler@4 login`, or set CLOUDFLARE_API_TOKEN');
  }
  say('building the hub');
  if (exec('npm', ['run', 'build:demo'], { cwd: ROOT, stdio: 'inherit' }) !== 0) fail('the hub did not build');
  if (!existsSync(join(ROOT, 'demo-dist', 'index.html'))) fail('demo-dist/index.html is missing');
  say(`uploading demo-dist to Cloudflare Pages (${project})`);
  const uploaded = exec(
    'npx',
    ['--yes', 'wrangler@4', 'pages', 'deploy', 'demo-dist', `--project-name=${project}`, '--commit-dirty=true'],
    { cwd: ROOT, stdio: 'inherit' },
  );
  if (uploaded !== 0) fail('the upload did not complete');
}

const mode = process.argv[2] ?? 'run';

if (mode === 'run') {
  await run();
} else if (mode === 'sync') {
  sync();
} else if (mode === 'deploy') {
  deploy();
} else if (mode === 'corpus') {
  corpus();
} else if (mode === 'viewer') {
  viewer();
} else if (mode === 'viewer-build') {
  viewerBuild();
} else if (mode === 'take') {
  take();
} else if (mode === 'flow') {
  flow();
} else if (mode === 'check') {
  check();
} else if (mode === 'show') {
  show();
} else if (mode === 'publish') {
  await publish();
} else {
  fail(`unknown command '${mode}': use run, sync, deploy, corpus, viewer, take, flow, check, show, or publish`);
}
