// The corpus hub's commands.
//
//   npm run corpus:source  take the export a producer published, and check it against its digest
//   npm run corpus:take    take it into this site and the board, and check both
//   npm run corpus:build   build the site and the board from what was taken
//   npm run corpus:flow    take and check, from what a producer published
//   npm run corpus:publish build and publish both to their Pages projects
//   npm run demo           the site beside a cockpit, both started and stopped together
//
// Two pipelines share this file. One runs in a checkout with the producers beside it (a person's machine, where
// KTEMA_DIR and DELTA_DIR name them): it exports the volume and builds everything from the sources. The other runs
// where the producers are not (CI, where their repositories are private): it fetches the export they published, refuses
// one that does not match its digest, and builds the site from it. `corpus:source`, `corpus:take` and `corpus:publish`
// are the second; `corpus:flow` asks for an export and then builds it, which is the whole of the second.
//
// Environment, all optional:
//   CORPUS_SOURCE   an export beside this checkout, which is copied rather than fetched
//   CORPUS_URL      the published export as a URL, which is what CI uses
//   KTEMA_DIR       a ktema checkout, so a local run can take the export it builds here
//   DELTA_DIR       a cockpit checkout, relative to this repository (../kletos/apps/delta)
//   CENTER_PORT     the site's port on this host (4321)
//   DELTA_PORT      the cockpit's port on this host (5276)
//   CENTER_PAGES_PROJECT, DELTA_PAGES_PROJECT  the Pages projects the publish targets

import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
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

/** Where this run reads the export from, once it has been taken. A remote export is fetched once and then reused. */
let fetched = '';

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
  fail(`the cockpit did not answer on ${url}`);
}

async function run() {
  const centerPort = process.env.CENTER_PORT ?? '4321';
  const deltaPort = process.env.DELTA_PORT ?? '5276';
  const deltaDir = resolve(ROOT, process.env.DELTA_DIR ?? '../kletos/apps/delta');

  const astro = join(ROOT, 'node_modules/.bin/astro');
  if (!existsSync(astro)) fail('the hub is not installed here: run npm install');

  // The served page and the board are the volume's own, so a run takes the export in first when one was named. `run.sh`
  // resolves where it is and passes it here; nothing is guessed from a sibling directory.
  if (process.env.CORPUS_URL || process.env.CORPUS_SOURCE) take();

  // A cockpit address given is a cockpit this host is not serving, which is what a run against a deployment is.
  let deltaUrl = process.env.DELTA_URL?.replace(/\/$/, '');
  let cockpit = null;

  if (!deltaUrl) {
    const vite = join(deltaDir, 'node_modules/.bin/vite');
    if (!existsSync(vite)) {
      fail(`no cockpit at ${deltaDir}: set DELTA_DIR to a checkout, or DELTA_URL to a cockpit already served`);
    }
    deltaUrl = `http://localhost:${deltaPort}`;

    // The preview server answers from the build, not from the sources, so a cockpit whose sources moved on is rebuilt
    // here unless the caller says the build in hand is the one to show.
    if (process.env.DEMO_REBUILD === '1' || !existsSync(join(deltaDir, 'dist-demo/index.html'))) {
      say('building the cockpit');
      if (exec('npm', ['run', 'build:demo'], { cwd: deltaDir, stdio: 'inherit' }) !== 0) {
        fail('the cockpit did not build');
      }
    }

    say(`the cockpit on ${deltaUrl}`);
    cockpit = spawn(vite, ['preview', '--port', deltaPort], {
      cwd: deltaDir,
      env: { ...process.env, DELTA_DEMO: '1' },
      stdio: 'inherit',
    });
    cockpit.on('error', (error) => fail(`the cockpit did not start: ${error.message}`));
    await answered(deltaUrl);
  }

  say(`the hub on http://localhost:${centerPort}`);

  const center = spawn(astro, ['dev', '--root', 'demo', '--port', centerPort, '--force'], {
    cwd: ROOT,
    env: { ...process.env, PUBLIC_DELTA_URL: `${deltaUrl}/` },
    stdio: 'inherit',
  });
  center.on('error', (error) => fail(`the hub did not start: ${error.message}`));

  // Both are stopped from here rather than left to the terminal's process group, because the cockpit is this command's
  // child and nothing else would take it down.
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

/**
 * The export, taken from wherever it is published.
 *
 * A local export is copied; a URL is fetched. Either way the whole export is in hand before anything is written, and
 * its digest is checked first, so a build never assembles from a corpus somebody edited after publishing it.
 *
 * Nothing is assumed about where a producer keeps its export: a tree that was not named is not read, so a build without
 * `CORPUS_URL` or `CORPUS_SOURCE` says so rather than assembling from a directory that happens to exist.
 */
function sourceOf() {
  // An export fetched once is where this run reads it: `take` asks twice, for the site and for the board, and fetching
  // the same twenty files twice is time spent on the network for an answer already in hand.
  if (fetched) return fetched;
  const named = process.env.CORPUS_SOURCE ?? process.env.CORPUS_URL;
  if (!named) {
    fail('no corpus: set CORPUS_URL to the published export, or CORPUS_SOURCE to one beside this checkout');
  }
  // A path is a directory that is already there; anything else is an address to fetch from. `run.sh` passes a sibling
  // checkout's build directory through the same variable, so the two are one answer to "where is the export".
  // A local export is copied into the same place a fetched one is, so the board's check reads one directory whichever
  // way this run got its corpus; a run that skipped the copy left `.corpus` a corpus behind and failed its own check.
  if (existsSync(named)) {
    const local = resolve(ROOT, named);
    const into = join(ROOT, '.corpus');
    if (local !== into) {
      rmSync(into, { recursive: true, force: true });
      cpSync(local, into, { recursive: true });
      say(`corpus: ${local} -> .corpus`);
    }
    // The hub's index sits beside the export rather than inside it, so a copy of the
    // export alone would leave the artifacts page with nothing to read. A producer's
    // run writes it one directory up; a fetched one arrives already placed.
    const beside = join(local, '..', 'index.json');
    if (existsSync(beside) && !existsSync(join(into, 'index.json'))) {
      copyFileSync(beside, join(into, 'index.json'));
      say('corpus: index.json -> .corpus/index.json');
    }
    return (fetched = into);
  }
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(named)) {
    fail(`${named} is not there: set CORPUS_URL to the published export, or CORPUS_SOURCE to a directory`);
  }
  const url = named;
  const into = join(ROOT, '.corpus');
  rmSync(into, { recursive: true, force: true });
  mkdirSync(into, { recursive: true });
  say(`corpus: fetching ${url}`);
  for (const name of ['records.json', 'bench.json', 'runs.json', 'values.json', 'coverage.json', 'corpus.json', 'digest']) {
    if (!fetchFile(`${url}/${name}`, join(into, name))) fail(`${url}/${name} did not answer`);
  }
  // The index sits at the repository root rather than under export/, and it is
  // optional: a hub recorded before version 0.3 states no artifacts, and a build
  // that insisted on one would refuse the corpus it already carries.
  if (!fetchFile(`${url}/../index.json`, join(into, 'index.json'))) {
    say('corpus: no hub index beside the export, so no artifacts are listed');
    writeFileSync(join(into, 'index.json'), JSON.stringify({ format: 'corpus-hub/0.2', artifacts: [] }));
  }
  say('corpus: fetching the documents');
  for (const file of indexOf(url)) {
    const target = join(into, 'docs', file);
    mkdirSync(join(target, '..'), { recursive: true });
    if (!fetchFile(`${url}/docs/${file}`, target)) fail(`${url}/docs/${file} did not answer`);
  }
  return (fetched = into);
}

/** One file, fetched into place, as whether it arrived. */
/**
 * One file, fetched into place, as whether it arrived.
 *
 * A raw host answers a burst of documents unevenly: the export is some twenty files asked for one after another, and a
 * request the host declined in the middle of that burst is the host asking to be waited for rather than a file the
 * export does not carry. So a failed take is tried again, with a pause that grows, and only then reported.
 */
function fetchFile(url, into, tries = 4) {
  for (let attempt = 0; attempt < tries; attempt += 1) {
    const got = spawnSync('curl', ['-fsS', '-L', '--max-time', '60', '-o', into, url], { stdio: 'ignore' });
    if (got.status === 0) return true;
    if (attempt + 1 < tries) spawnSync('sleep', [String(attempt + 1)], { stdio: 'ignore' });
  }
  return false;
}

/**
 * The documents an export publishes, read from the export itself.
 *
 * `documents.txt` states the names, including the ones under a directory, so a raw host answers it directly and no
 * listing call is made. A hub that holds the export as a git tree is read the same way a local checkout is.
 */
function indexOf(url) {
  const listing = join(ROOT, '.corpus', 'documents.txt');
  if (!fetchFile(`${url}/documents.txt`, listing)) {
    fail(`${url}/documents.txt did not answer: an export states the documents it carries`);
  }
  return readFileSync(listing, 'utf8')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
}

/**
 * An export checked against its own digest.
 *
 * The digest is computed over the exported files and the documents, by the same rule the producer's assembly uses. A
 * source that does not match its digest is an export somebody edited after publishing, and a site built from it would
 * state a run nobody made.
 */
function digestOf(directory) {
  const names = ['records.json', 'bench.json', 'runs.json', 'values.json', 'coverage.json'];
  const lines = names.map((name) => {
    const file = join(directory, name);
    if (!existsSync(file)) fail(`${file} is missing: the export states its files and its digest`);
    return `${sha256(readFileSync(file))}  ${name}`;
  });
  const docs = join(directory, 'docs');
  if (!existsSync(docs)) fail(`${docs} is missing: the export carries its documents`);
  for (const file of treeOf(docs)) {
    lines.push(`${sha256(readFileSync(join(docs, file)))}  ${join('docs', file)}`);
  }
  // The listing the producer digests names its files relative to the export, and the newline at its end belongs to it:
  // the digest is over the bytes of the file, not over the lines read out of it.
  return sha256(Buffer.from(`${lines.join('\n')}\n`));
}

/** The sha256 of bytes, in the form `shasum -a 256` writes. */
function sha256(bytes) {
  return createHash('sha256').update(bytes).digest('hex');
}

/**
 * The export this site was built from, taken from wherever it is published.
 *
 * The source is checked against its digest first, so a copy this build takes is the one the producer stated. Nothing is
 * written before the whole export is in hand: a half-taken corpus would be a page a corpus apart from its documents.
 */
function source() {
  const from = sourceOf();
  if (!existsSync(from)) {
    fail(`${from} is not there: set CORPUS_SOURCE to a published export, or run the producer's export`);
  }
  const held = existsSync(join(from, 'digest')) ? readFileSync(join(from, 'digest'), 'utf8').trim() : '';
  if (!held) fail(`${join(from, 'digest')} is missing: an export states the digest of its own contents`);
  const now = digestOf(from);
  if (now !== held) {
    fail(`${from} does not match its digest: ${held.slice(0, 12)}, and its contents digest to ${now.slice(0, 12)}`);
  }
  say(`corpus: the source matches its digest (${held.slice(0, 12)})`);
  return from;
}

/**
 * The records this site draws, taken from the export.
 *
 * The site holds no measurement of its own: `bench.json` is the rows a page draws, `corpus.json` is every record with the
 * claim each one rests on, `values.json` is the strings a document's placeholders ask for, and `coverage.json` is the
 * lattice a build page reads. All of them are written by the producer's assembly, so publishing reads them rather than
 * restating them.
 */
function corpus() {
  source();
  const exported = sourceOf();
  for (const [from, to] of pairs()) {
    const source = join(exported, from);
    if (!existsSync(source)) {
      fail(`${source} is not there: run corpus/assembly/export.sh in the ktema checkout`);
    }
    copyFileSync(source, join(ROOT, to));
    say(`corpus: ${from} -> ${to}`);
  }

  // The documents are the fact in the form a person reads, so the hub renders the corpus's own text rather than a
  // copy kept here. The directory is replaced whole, so a document the corpus dropped stops being a page.
  const docs = join(exported, 'docs');
  if (!existsSync(docs)) fail(`${docs} is not there: run corpus/assembly/export.sh in the ktema checkout`);
  rmSync(join(ROOT, 'demo/src/posts'), { recursive: true, force: true });
  cpSync(docs, join(ROOT, 'demo/src/posts'), { recursive: true });
  say('corpus: corpus/export/docs -> demo/src/posts');
}

/**
 * The whole pipeline, from the volume to both consumers.
 *
 * The corpus is measured by its producers, exported once, and taken into the site and the board. Each consumer's own
 * check runs here, so a copy that is not the export stops the flow rather than being served.
 */
function take() {
  const exported = sourceOf();
  corpus();

  const delta = resolve(ROOT, process.env.DELTA_DIR ?? '../kletos/apps/delta');
  const corpusTool = join(delta, 'tools/corpus.mjs');
  if (existsSync(corpusTool)) {
    say('the board takes the corpus');
    // The board reads the export from the same address this site did, so both renderings are drawn from one source and
    // neither carries its own copy of it.
    const env = { ...process.env, CORPUS_SOURCE: exported };
    const steps = [
      [corpusTool],
      [join(delta, 'tools/corpus-board.mjs')],
      [join(delta, 'tools/board.mjs'), '--set', 'corpus'],
    ];
    for (const [script, ...args] of steps) {
      if (exec(process.execPath, [script, ...args], { cwd: delta, env, stdio: 'inherit' }) !== 0) {
        fail('the board did not take the corpus');
      }
    }
    const checks = [
      [corpusTool, '--check'],
      [join(delta, 'tools/corpus-board.mjs'), '--check'],
      [join(delta, 'tools/board.mjs'), '--set', 'corpus', '--check'],
    ];
    for (const [script, ...args] of checks) {
      if (exec(process.execPath, [script, ...args], { cwd: delta, env, stdio: 'inherit' }) !== 0) {
        fail('the board is not the corpus');
      }
    }
  } else {
    say(`no cockpit at ${delta}: the site is the only consumer taken`);
  }

  check();
}

/**
 * The whole flow here: take what the producer published, build, and check.
 *
 * The export is the producer's. This command reads it, refuses it when it does not match its digest, and builds both
 * renderings from it, so the pipeline a CI job runs is the one a person runs.
 */
function flow() {
  take();

  say('building the site and the board');
  if (exec('npm', ['run', 'build:demo'], { cwd: ROOT, stdio: 'inherit' }) !== 0) fail('the site did not build');
  const delta = resolve(ROOT, process.env.DELTA_DIR ?? '../kletos/apps/delta');
  if (existsSync(join(delta, 'package.json'))) {
    if (exec('npm', ['run', 'build:demo'], { cwd: delta, stdio: 'inherit' }) !== 0) fail('the board did not build');
  }
}

/**
 * The whole pipeline, from the volume to a served page.
 *
 * The corpus is taken first, which means running ktema's export against the volume already there and then copying what
 * it wrote. Nothing is measured: a preview reads what earlier runs left, which is the property the corpus exists to
 * give. The hub is built and served, and Control-C stops it.
 */
function show() {
  flow();

  say('building the hub');
  if (exec('npm', ['run', 'build:demo'], { cwd: ROOT, stdio: 'inherit' }) !== 0) fail('the hub did not build');
  if (!existsSync(join(ROOT, 'demo-dist', 'index.html'))) fail('demo-dist/index.html is missing');

  const port = process.env.CENTER_PORT ?? '4321';
  say(`serving http://localhost:${port}/ (Control-C stops it)`);
  const served = spawn('npm', ['run', 'preview:demo', '--', '--port', port], { cwd: ROOT, stdio: 'inherit' });
  for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => served.kill(signal));
  served.on('exit', (code) => process.exit(code ?? 0));
}

/**
 * The files the hub is drawn from, as the pairs the export owns.
 *
 * A pair is the corpus's own name and the file the site imports. Keeping the two names in one list is what lets the
 * check, the take, and a reader of this file agree about which copies are copies.
 */
function pairs() {
  return [
    // The corpus is one document: the records, the measurements, the values a document asks for, the coverage
    // lattice and the documents themselves. A renderer that reads it reads the same rows another renderer does.
    ['corpus.json', 'demo/src/data/corpus.json'],
    // The hub's own index, which is where the artifacts it states by reference are
    // named. A page that lists them reads this rather than walking the repository.
    ['index.json', 'demo/src/data/hub-index.json'],
  ];
}

/** Every file under a directory, as relative paths, so two trees are compared whole. */
function treeOf(directory) {
  return readdirSync(directory, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => relative(directory, join(entry.parentPath ?? entry.path, entry.name)))
    .sort();
}

/**
 * Whether the hub is still the export it was taken from.
 *
 * A checkout of this repository alone has no volume beside it, and the committed copy is then the only copy: the check
 * skips rather than calling that a failure. Where the export is there, a difference is a page that would quote a run
 * nobody made, so the run stops and names the command that fixes it.
 */
function check() {
  // A tree that has already taken an export needs no address: the copy it took is the one its files were written from,
  // so the check reads that rather than asking for the same export twice.
  const held = join(ROOT, '.corpus');
  const exported = process.env.CORPUS_URL || process.env.CORPUS_SOURCE || !existsSync(held) ? sourceOf() : held;
  const wanted = pairs();
  if (wanted.some(([from]) => !existsSync(join(exported, from)))) {
    say('corpus: no export beside this checkout, so the committed copy is what is served');
    return;
  }
  const drift = [];
  for (const [from, to] of wanted) {
    if (!existsSync(join(ROOT, to))) drift.push(`${to} is missing`);
    else if (!readFileSync(join(exported, from)).equals(readFileSync(join(ROOT, to)))) drift.push(`${to} is not ${from}`);
  }
  const docs = join(exported, 'docs');
  const posts = join(ROOT, 'demo/src/posts');
  if (existsSync(docs)) {
    const left = treeOf(docs);
    const right = existsSync(posts) ? treeOf(posts) : [];
    for (const file of left) {
      if (!existsSync(join(posts, file))) drift.push(`demo/src/posts/${file} is missing`);
      else if (!readFileSync(join(docs, file)).equals(readFileSync(join(posts, file)))) {
        drift.push(`demo/src/posts/${file} is not ${join('docs', file)}`);
      }
    }
    for (const file of right) {
      if (!left.includes(file)) drift.push(`demo/src/posts/${file} is not in the export`);
    }
  }
  if (drift.length) {
    for (const line of drift) process.stderr.write(`demo: ${line}\n`);
    fail('the site is not the export: run npm run corpus:take');
  }
  say('corpus: the hub is the export it was taken from');
}

/**
 * Both renderings of one export, published from here.
 *
 * This repository assembles a corpus into its artifacts: the site, and the board that names the site's pages. So one
 * command builds both from the export it took and publishes each to its own Pages project. They are published in one
 * run because they are two renderings of one corpus: a site a corpus apart from the board would be a board whose drift
 * note is the only thing it can say.
 */

/**
 * Every address the viewer's board opens a window on, read from the board the build wrote.
 *
 * A board names a take or a still by address, and the address is served by somebody: the hub for a path the site
 * publishes, a bucket for a file the corpus recorded. A board published with an address nothing answers is a reader's
 * window that never fills, and the build cannot see it because the build never opens the address.
 *
 * A named board is one file, `projects/<name>.json`, holding every project it draws; the complete board writes the same
 * shape, so both are read the same way.
 */
function windowsOf(projects) {
  const addresses = new Set();
  for (const entry of readdirSync(projects, { withFileTypes: true })) {
    if (!entry.isFile() || !entry.name.endsWith('.json')) continue;
    const declared = JSON.parse(readFileSync(join(projects, entry.name), 'utf8'));
    // A board is a list of projects; a project's own file has none and is read as one project by the frame.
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
 *
 * A status alone is not the answer. The hub is a single page whose router returns `index.html` for a path it does not
 * hold, so a take the site stopped carrying answers `200 text/html` and a player given it plays nothing. What a
 * window needs is the medium: a `video/*` for a take and an `image/*` for a still. That is what is read here, and a
 * `404` or an HTML page for a file is the failure this exists to stop.
 *
 * A network the check cannot reach is reported rather than read as a pass: an address nobody could ask about is not
 * an address that answered.
 */
async function answers(address, tries = 3) {
  const wants = /\.(?:mp4|webm|mov|m4v)(?:[?#]|$)/i.test(address) ? 'video' : 'image';
  let why = '';
  // A host that does not answer inside the timeout is not a host that serves nothing, and a publish stopped by a slow
  // network is worse than one stopped by a missing file: the same address is asked again before it is called broken.
  for (let attempt = 0; attempt < tries; attempt += 1) {
    try {
      // The first byte rather than a HEAD, because a HEAD is what a Pages host answers with a body it then closes: the
      // connection error reads as a file that serves nothing, while the range request a player makes is the one that
      // reports what the address really is.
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

/**
 * Refuse to publish a board whose windows point at addresses nothing serves.
 *
 * This is the one failure a build cannot see and a reader meets first: the corpus moved a take to a bucket while the
 * site stopped carrying it, and the board kept the path. The run stops here rather than publishing windows over
 * nothing, so a deployment never leaves the two renderings a corpus apart.
 */
async function windowsAnswer(projects) {
  const addresses = windowsOf(projects);
  if (addresses.length === 0) return;
  say(`checking ${addresses.length} window address(es) the board opens`);
  // One at a time: a board names a dozen and a half addresses, and asking for all of them at once is a burst the host
  // met with connections it closed, which read as files that serve nothing.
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

async function publish() {
  // One project serves the hub. `CENTER_PAGES_PROJECT` names another, or several separated by commas, when a deployment
  // reaches more than one host.
  const sites = (process.env.CENTER_PAGES_PROJECT ?? 'ktema-corpus-hub').split(',');
  const viewer = process.env.DELTA_PAGES_PROJECT ?? 'ktema-corpus-viewer';
  const delta = resolve(ROOT, process.env.DELTA_DIR ?? '../kletos/apps/delta');

  take();

  if (exec('npx', ['--yes', 'wrangler@4', 'whoami'], { cwd: ROOT, stdio: 'ignore' }) !== 0) {
    fail('Wrangler is not logged in: run `npx wrangler@4 login`, or set CLOUDFLARE_API_TOKEN');
  }

  say('building the hub');
  if (exec('npm', ['run', 'build:demo'], { cwd: ROOT, stdio: 'inherit' }) !== 0) fail('the hub did not build');
  // A build that exits zero without a home page would publish a shell with nothing in it.
  if (!existsSync(join(ROOT, 'demo-dist', 'index.html'))) fail('demo-dist/index.html is missing');
  // The plans' section stands when the corpus states a plan and is hidden when it states none. A plan says
  // `kind: planned`, and the section's own mark is what the build drew from that: a section drawn where the corpus states
  // no plan is a page whose plans went missing, or one whose plans never reached it.
  const home = readFileSync(join(ROOT, 'demo-dist', 'index.html'), 'utf8');
  const posts = existsSync(join(ROOT, 'demo/src/posts')) ? join(ROOT, 'demo/src/posts') : null;
  const stated = posts
    ? readdirSync(posts)
        .filter((name) => name.endsWith('.md'))
        .some((name) => {
          const front = readFileSync(join(posts, name), 'utf8').split('\n---')[0];
          // A plan is a page the center does not carry: no `kind`, or `planned` where it says so outright, and no
          // demonstration named. The hub draws exactly this set.
          const kind = /^\s+kind:\s*"?([a-z]+)"?\s*$/m.exec(front)?.[1];
          const planned = kind === undefined || kind === 'planned';
          return planned && !/^\s+demonstration:/m.test(front);
        })
    : false;
  const hidden = /<section class="further" hidden>/.test(home);
  if (stated && hidden) fail('the corpus states a plan, and the home page hides the section it stands in');
  if (!stated && !hidden) fail('the corpus states no plan, and the home page draws an empty section of them');

  say('building the viewer');
  // The board is what the build draws, and a build that names none draws the demonstration. This one is the corpus board,
  // because that is what Corpus Space is: the records, not Delta shown as itself.
  if (exec('npm', ['run', 'build:demo'], { cwd: delta, stdio: 'inherit', env: boardEnv(delta) }) !== 0) {
    fail('the board did not build');
  }
  const built = join(delta, 'dist-demo');
  for (const need of ['index.html', '_redirects']) {
    if (!existsSync(join(built, need))) fail(`the board has no ${need} in its build`);
  }
  // A named board is written beside the app at its own path, and no `projects.json` is made at all. A build that
  // shipped the demonstration while being published as the corpus would replace the corpus with the demo, and a reader
  // would have no way to tell, so the board the build opens with is read back from what it wrote.
  const drawn = join(built, 'projects', `${VIEW_BOARD}.json`);
  if (!existsSync(drawn)) fail(`the viewer build has no projects/${VIEW_BOARD}.json: it drew another board`);
  const shipped = JSON.parse(readFileSync(drawn, 'utf8'));
  if (!shipped.opens?.startsWith(VIEW_BOARD)) {
    fail(`the viewer build opens with ${shipped.opens} rather than a ${VIEW_BOARD} blackboard`);
  }

  // The last thing before an upload: every address the board opens a window on has to answer. A corpus that moved its
  // takes and a site that still names the old paths is the drift a build cannot see, and publishing it would ship
  // windows over nothing.
  await windowsAnswer(join(built, 'projects'));

  // The hub first: the viewer names its pages, so the page a reader opens is the one this run published.
  for (const site of sites) {
    say(`uploading demo-dist to Cloudflare Pages (${site})`);
    const uploaded = exec(
      'npx',
      ['--yes', 'wrangler@4', 'pages', 'deploy', 'demo-dist', `--project-name=${site}`, '--commit-dirty=true'],
      { cwd: ROOT, stdio: 'inherit' },
    );
    if (uploaded !== 0) fail(`the hub did not publish to ${site}`);
  }

  say(`uploading the viewer to Cloudflare Pages (${viewer})`);
  const second = exec(
    'npx',
    ['--yes', 'wrangler@4', 'pages', 'deploy', 'dist-demo', `--project-name=${viewer}`, '--commit-dirty=true'],
    { cwd: delta, stdio: 'inherit' },
  );
  if (second !== 0) fail('the viewer did not publish');
}

/**
 * The hub alone, for a deployment that publishes one surface.
 *
 * `npm run demo:deploy` is that case. The full pipeline is `corpus:publish`, which publishes the hub and the viewer
 * together; this is kept for a deployment that reaches one of them.
 */
function deploy() {
  const project = process.env.CENTER_PAGES_PROJECT ?? 'ktema-corpus-hub';
  take();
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
} else if (mode === 'deploy') {
  deploy();
} else if (mode === 'corpus') {
  corpus();
} else if (mode === 'take') {
  take();
} else if (mode === 'flow') {
  flow();
} else if (mode === 'source') {
  source();
} else if (mode === 'check') {
  check();
} else if (mode === 'show') {
  show();
} else if (mode === 'publish') {
  await publish();
} else {
  fail(`unknown command '${mode}': use run, source, take, flow, check, show, publish, deploy, or corpus`);
}
