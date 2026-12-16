// Vacuum the corpus from its sources into a publishable export.
//
// One command reads the source checkout, resolves the volume daemon from a local build or the
// published release asset, runs the source export, assembles the hub index, and optionally
// records the export to corpus-board. Without `--record` the take is local; with it the take is
// pinned to the corpus-board commit that recorded it.
//
// Usage:
//   node tools/corpus/vacuum.mjs                  export and take locally
//   node tools/corpus/vacuum.mjs --record         record to corpus-board and take the pinned export
//   node tools/corpus/vacuum.mjs --no-take        export without updating the site
//   node tools/corpus/vacuum.mjs --refresh-daemon ignore a cached daemon download
//
// Environment:
//   KTEMA_DIR           the ktema checkout (default ../ktema)
//   KTEMA_DAEMON        the daemon binary to use
//   CORPUS_READ_TOKEN   read access to ktema and its release assets (falls back to GH_TOKEN)
//   CORPUS_HUB_TOKEN    write access to corpus-board (falls back to GH_TOKEN)
//   CORPUS_HUB          owner/name of the hub (default ktema-systems/corpus-board)
//   CORPUS_BRANCH       branch the hub publishes from (default main)

import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  chmodSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  renameSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const DAEMON_REPO = 'ktema-systems/ktema';
const DAEMON_TAG = 'daemon';

const say = (line) => process.stdout.write(`vacuum: ${line}\n`);
const fail = (line) => {
  process.stderr.write(`vacuum: ${line}\n`);
  process.exit(1);
};

let ghToken;
function ghCliToken() {
  if (ghToken !== undefined) return ghToken;
  const result = spawnSync('gh', ['auth', 'token'], { encoding: 'utf8' });
  ghToken = result.status === 0 ? result.stdout.trim() : '';
  return ghToken;
}

function tokenFrom(...names) {
  for (const name of names) {
    const value = process.env[name];
    if (value && value.trim()) return value.trim();
  }
  return '';
}

function readToken() {
  return tokenFrom('CORPUS_READ_TOKEN', 'GH_TOKEN', 'GITHUB_TOKEN') || ghCliToken();
}

function hubToken() {
  return tokenFrom('CORPUS_HUB_TOKEN', 'GH_TOKEN', 'GITHUB_TOKEN') || ghCliToken();
}

const normalizeDigest = (value) => String(value ?? '').trim().replace(/^sha256:/, '');
const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');
const sha256File = (path) => sha256(readFileSync(path));

function run(command, args, options = {}) {
  const result = spawnSync(command, args, { stdio: 'inherit', ...options });
  if (result.error) fail(`${command} did not run: ${result.error.message}`);
  if (result.status !== 0) fail(`${command} ${args.join(' ')} exited ${result.status}`);
}

function requireTools() {
  for (const tool of ['jq', 'xxd', 'nc']) {
    const found = spawnSync('sh', ['-c', `command -v ${tool}`], { stdio: 'ignore' });
    if (found.status !== 0) fail(`the corpus assembly needs ${tool}`);
  }
}

function platformTriple() {
  if (process.platform === 'linux' && process.arch === 'x64') return 'x86_64-unknown-linux-gnu';
  if (process.platform === 'linux' && process.arch === 'arm64') return 'aarch64-unknown-linux-gnu';
  return null;
}

function isExecutable(path) {
  try {
    return statSync(path).isFile() && (statSync(path).mode & 0o111) !== 0;
  } catch {
    return false;
  }
}

function canRun(path) {
  const result = spawnSync(path, ['--help'], { stdio: 'ignore', timeout: 5000 });
  return result.status === 0;
}

function localDaemonCandidates(ktema) {
  const candidates = [join(ktema, 'target', 'release', 'ktema-daemon')];
  const triple = platformTriple();
  if (triple) candidates.push(join(ktema, 'target', triple, 'release', 'ktema-daemon'));
  return candidates;
}

async function releaseAsset(token, asset) {
  const headers = {
    accept: 'application/octet-stream',
    'x-github-api-version': '2022-11-28',
  };
  if (token) headers.authorization = `Bearer ${token}`;
  const response = await fetch(asset.url, {
    headers,
    redirect: 'follow',
    signal: AbortSignal.timeout(120000),
  });
  if (!response.ok) fail(`${asset.name} answered ${response.status}`);
  return Buffer.from(await response.arrayBuffer());
}

async function daemonRelease(token) {
  const headers = {
    accept: 'application/vnd.github+json',
    'x-github-api-version': '2022-11-28',
  };
  if (token) headers.authorization = `Bearer ${token}`;
  const response = await fetch(
    `https://api.github.com/repos/${DAEMON_REPO}/releases/tags/${DAEMON_TAG}`,
    { headers, signal: AbortSignal.timeout(30000) },
  );
  if (!response.ok) {
    fail(
      `cannot read ${DAEMON_REPO} release ${DAEMON_TAG} (${response.status}): ` +
        'set CORPUS_READ_TOKEN, or build the daemon in the ktema checkout and set KTEMA_DAEMON',
    );
  }
  return response.json();
}

async function expectedDaemonDigest(release, token, assetName) {
  const manifest = release.assets.find((asset) => asset.name === 'daemon.json');
  if (manifest) {
    const bytes = await releaseAsset(token, manifest);
    const parsed = JSON.parse(bytes.toString('utf8'));
    const digest = normalizeDigest(parsed.sha256);
    if (digest) return { digest, commit: parsed.commit ?? '' };
  }
  const checksum = release.assets.find((asset) => asset.name === `${assetName}.sha256`);
  if (checksum) {
    const text = (await releaseAsset(token, checksum)).toString('utf8').trim();
    const digest = normalizeDigest(text.split(/\s+/)[0]);
    if (digest) return { digest, commit: '' };
  }
  fail(`the daemon release carries no digest for ${assetName}`);
}

async function downloadDaemon(triple, refresh) {
  const assetName = `ktema-daemon-${triple}`;
  const token = readToken();
  if (!token) {
    fail(
      `no local ktema-daemon and no token to download ${assetName}: ` +
        'build the daemon in the ktema checkout, set KTEMA_DAEMON, or set CORPUS_READ_TOKEN',
    );
  }
  const release = await daemonRelease(token);
  const asset = release.assets.find((one) => one.name === assetName);
  if (!asset) fail(`${DAEMON_REPO} release ${DAEMON_TAG} carries no ${assetName}`);
  const expected = await expectedDaemonDigest(release, token, assetName);
  const cache = join(ROOT, '.corpus', 'daemon');
  const binary = join(cache, assetName);
  const manifestFile = join(cache, `${assetName}.sha256`);

  if (!refresh && existsSync(binary) && existsSync(manifestFile)) {
    const cached = normalizeDigest(readFileSync(manifestFile, 'utf8'));
    if (cached === expected.digest && sha256File(binary) === expected.digest) {
      chmodSync(binary, 0o755);
      say(`daemon: cached ${assetName} at ${expected.digest.slice(0, 12)}`);
      return binary;
    }
  }

  const bytes = await releaseAsset(token, asset);
  const digest = sha256(bytes);
  if (digest !== expected.digest) {
    fail(`${assetName} digest is ${digest.slice(0, 12)}, and the release states ${expected.digest.slice(0, 12)}`);
  }
  mkdirSync(cache, { recursive: true });
  const temporary = `${binary}.tmp`;
  writeFileSync(temporary, bytes);
  chmodSync(temporary, 0o755);
  renameSync(temporary, binary);
  writeFileSync(manifestFile, `sha256:${expected.digest}\n`);
  const commit = expected.commit ? ` from ${expected.commit.slice(0, 12)}` : '';
  say(`daemon: downloaded ${assetName}${commit} (${expected.digest.slice(0, 12)})`);
  return binary;
}

async function resolveDaemon(ktema, named, refresh) {
  if (named) {
    if (!isExecutable(named)) fail(`${named} is not an executable ktema-daemon`);
    if (!canRun(named)) fail(`${named} did not answer --help`);
    say(`daemon: ${named}`);
    return named;
  }
  for (const candidate of localDaemonCandidates(ktema)) {
    if (isExecutable(candidate) && canRun(candidate)) {
      say(`daemon: ${candidate}`);
      return candidate;
    }
  }
  const triple = platformTriple();
  if (!triple) {
    fail(
      `no local ktema-daemon in ${ktema}: build it with 'cargo build --release -p ktema-daemon', ` +
        'or set KTEMA_DAEMON',
    );
  }
  return downloadDaemon(triple, refresh);
}

function runExport(ktema, daemon) {
  requireTools();
  run('bash', ['corpus/assembly/export.sh'], {
    cwd: ktema,
    env: { ...process.env, KTEMA_DAEMON: daemon },
  });
  const directory = join(ktema, '.build', 'corpus', 'export');
  const document = join(directory, 'corpus.json');
  if (!existsSync(document)) fail(`${document} was not written`);
  const exportDocument = JSON.parse(readFileSync(document, 'utf8'));
  if (!exportDocument.digest) fail(`${document} states no digest`);
  return { directory, digest: exportDocument.digest };
}

function readJson(path) {
  try {
    return JSON.parse(readFileSync(path, 'utf8'));
  } catch {
    return null;
  }
}

function localArtifacts(ktema) {
  const file = join(ktema, '.build', 'corpus', 'artifacts.json');
  if (existsSync(file)) {
    const rows = readJson(file);
    if (Array.isArray(rows) && rows.length > 0) return rows;
  }
  const indexFile = join(ktema, '.build', 'corpus', 'index.json');
  if (existsSync(indexFile)) {
    const rows = readJson(indexFile)?.artifacts;
    if (Array.isArray(rows) && rows.length > 0) return rows;
  }
  return null;
}

async function publishedIndex(repo, branch, token, required = false) {
  let why = '';
  try {
    if (token) {
      const response = await fetch(
        `https://api.github.com/repos/${repo}/contents/index.json?ref=${encodeURIComponent(branch)}`,
        {
          headers: {
            accept: 'application/vnd.github+json',
            authorization: `Bearer ${token}`,
            'x-github-api-version': '2022-11-28',
          },
          signal: AbortSignal.timeout(15000),
        },
      );
      if (response.ok) {
        const body = await response.json();
        if (body?.content) return JSON.parse(Buffer.from(body.content, 'base64').toString('utf8'));
      } else if (response.status !== 404) {
        why = `GitHub API answered ${response.status}`;
      }
    }
    const response = await fetch(`https://raw.githubusercontent.com/${repo}/${branch}/index.json`, {
      signal: AbortSignal.timeout(15000),
    });
    if (response.ok) return response.json();
    if (response.status !== 404) why = `raw host answered ${response.status}`;
  } catch (error) {
    why = error instanceof Error ? error.message : String(error);
  }
  if (required && why) fail(`cannot read the existing index for ${repo}@${branch}: ${why}`);
  return null;
}

function hubIndex(repo, branch, digest, artifacts) {
  const index = {
    format: 'corpus-hub/0.3',
    digest: normalizeDigest(digest),
    export: `https://raw.githubusercontent.com/${repo}/${branch}/export`,
    holds: ['export'],
    artifacts,
    renderings: [
      {
        id: 'site',
        title: 'Ktema Systems Corpus Hub',
        url: 'https://hub.ktema.systems',
        role: 'the pages, rendered once',
      },
      {
        id: 'space',
        title: 'Corpus Space',
        url: 'https://space.ktema.systems',
        role: 'the corpus as a board',
      },
    ],
  };
  return Buffer.from(`${JSON.stringify(index, null, 2)}\n`);
}

function filesUnder(directory, into) {
  if (!existsSync(directory)) return [];
  const files = [];
  for (const entry of readdirSync(directory, { recursive: true, withFileTypes: true })) {
    const path = join(entry.parentPath ?? entry.path, entry.name);
    if (!statSync(path).isFile()) continue;
    files.push({ path: `${into}/${relative(directory, path)}`, bytes: readFileSync(path) });
  }
  return files;
}

function depositFiles(exportDir) {
  const files = [];
  for (const entry of readdirSync(exportDir, { withFileTypes: true })) {
    if (!entry.isFile()) continue;
    files.push({ path: `export/${entry.name}`, bytes: readFileSync(join(exportDir, entry.name)) });
  }
  files.push(...filesUnder(join(exportDir, 'docs'), 'export/docs'));
  return files;
}

const blobOf = (bytes) => createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex');

async function askHub(repo, token, path, init = {}) {
  const response = await fetch(`https://api.github.com/repos/${repo}${path}`, {
    ...init,
    headers: {
      accept: 'application/vnd.github+json',
      authorization: `Bearer ${token}`,
      'x-github-api-version': '2022-11-28',
      ...(init.headers ?? {}),
    },
    signal: AbortSignal.timeout(30000),
  });
  if (response.status === 404) return null;
  const body = await response.json().catch(() => null);
  if (response.status === 409 && /empty/i.test(body?.message ?? '')) return null;
  if (!response.ok) fail(`${repo}${path} answered ${response.status}: ${body?.message ?? 'no message'}`);
  return body;
}

async function recordHub({ repo, branch, exportDir, indexBytes, digest, token }) {
  const files = depositFiles(exportDir);
  const digestHex = normalizeDigest(digest);
  say(`${files.length} file(s), export ${digestHex.slice(0, 12)}`);

  const stale = [];
  for (const file of files) {
    const held = await askHub(repo, token, `/contents/${file.path}?ref=${branch}`);
    if (held?.sha !== blobOf(file.bytes)) stale.push(file);
  }

  const head = await askHub(repo, token, `/git/ref/heads/${branch}`);
  const base = head?.object?.sha ?? null;
  const indexAt = await askHub(repo, token, `/contents/index.json?ref=${branch}`);
  const indexMoved = indexAt?.sha !== blobOf(indexBytes);

  if (!stale.length && !indexMoved) {
    if (!base) fail(`${repo}@${branch} holds no commit`);
    say(`${repo}@${branch} already holds this corpus and this index`);
    return { sha: base, committed: false };
  }

  const baseTree = base ? (await askHub(repo, token, `/git/commits/${base}`))?.tree?.sha : null;
  if (base && !baseTree) fail(`${repo}@${branch} names no tree`);

  const tree = [];
  for (const file of stale) {
    const blob = await askHub(repo, token, '/git/blobs', {
      method: 'POST',
      body: JSON.stringify({ content: file.bytes.toString('base64'), encoding: 'base64' }),
    });
    if (!blob?.sha) fail(`${file.path} did not become a blob`);
    tree.push({ path: file.path, mode: '100644', type: 'blob', sha: blob.sha });
  }
  if (indexMoved) {
    const blob = await askHub(repo, token, '/git/blobs', {
      method: 'POST',
      body: JSON.stringify({ content: indexBytes.toString('base64'), encoding: 'base64' }),
    });
    if (!blob?.sha) fail('the index did not become a blob');
    tree.push({ path: 'index.json', mode: '100644', type: 'blob', sha: blob.sha });
  }

  const made = await askHub(repo, token, '/git/trees', {
    method: 'POST',
    body: JSON.stringify(baseTree ? { base_tree: baseTree, tree } : { tree }),
  });
  if (!made?.sha) fail('the tree was not made');

  const commit = await askHub(repo, token, '/git/commits', {
    method: 'POST',
    body: JSON.stringify({
      message: `corpus: the corpus at export ${digestHex.slice(0, 12)}`,
      tree: made.sha,
      parents: base ? [base] : [],
    }),
  });
  if (!commit?.sha) fail('the commit was not made');

  if (base) {
    const moved = await askHub(repo, token, `/git/refs/heads/${branch}`, {
      method: 'PATCH',
      body: JSON.stringify({ sha: commit.sha, force: false }),
    });
    if (!moved) fail('the branch did not move');
  } else {
    const born = await askHub(repo, token, '/git/refs', {
      method: 'POST',
      body: JSON.stringify({ ref: `refs/heads/${branch}`, sha: commit.sha }),
    });
    if (!born) fail(`the hub has no branch ${branch}`);
  }

  say(
    `${repo}@${branch} holds the corpus at ${commit.sha.slice(0, 12)} ` +
      `(${stale.length} record file(s), index ${indexMoved ? 'updated' : 'unchanged'})`,
  );
  return { sha: commit.sha, committed: true };
}

function takeFrom(source, url) {
  const env = { ...process.env };
  delete env.CORPUS_SOURCE;
  delete env.CORPUS_URL;
  if (url) env.CORPUS_URL = url;
  else env.CORPUS_SOURCE = source;
  run(process.execPath, [join(ROOT, 'tools', 'demo.mjs'), 'take'], { cwd: ROOT, env });
}

function usage() {
  process.stdout.write(`vacuum: read the corpus sources, export, and take the result

Usage:
  node tools/corpus/vacuum.mjs
  node tools/corpus/vacuum.mjs --record
  node tools/corpus/vacuum.mjs --no-take
  node tools/corpus/vacuum.mjs --source DIR --daemon PATH

Options:
  --record           record the export and index in corpus-board, then take that commit
  --no-take          export only; do not update the site
  --refresh-daemon   ignore a cached daemon download
  --source DIR       the ktema checkout (default KTEMA_DIR or ../ktema)
  --daemon PATH      the ktema-daemon binary (default KTEMA_DAEMON, local build, or release asset)
  --repo OWNER/NAME  the corpus hub (default CORPUS_HUB or ktema-systems/corpus-board)
  --branch NAME      the hub branch (default CORPUS_BRANCH or main)
  --help             this text
`);
}

async function main() {
  const argv = process.argv.slice(2);
  let record = false;
  let take = true;
  let refreshDaemon = false;
  let sourceArg = '';
  let daemonArg = '';
  let repoArg = '';
  let branchArg = '';

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    const value = () => {
      index += 1;
      if (index >= argv.length) fail(`${arg} wants a value`);
      return argv[index];
    };
    switch (arg) {
      case '--record':
        record = true;
        break;
      case '--no-take':
        take = false;
        break;
      case '--refresh-daemon':
        refreshDaemon = true;
        break;
      case '--source':
        sourceArg = value();
        break;
      case '--daemon':
        daemonArg = value();
        break;
      case '--repo':
        repoArg = value();
        break;
      case '--branch':
        branchArg = value();
        break;
      case '-h':
      case '--help':
        usage();
        return;
      default:
        fail(`unknown option ${arg}`);
    }
  }

  const ktema = resolve(ROOT, sourceArg || process.env.KTEMA_DIR || '../ktema');
  if (!existsSync(join(ktema, 'corpus', 'assembly', 'export.sh'))) {
    fail(`${ktema} is not a ktema checkout: set KTEMA_DIR or --source`);
  }
  const repo = repoArg || process.env.CORPUS_HUB || 'ktema-systems/corpus-board';
  const branch = branchArg || process.env.CORPUS_BRANCH || 'main';

  const daemon = await resolveDaemon(ktema, daemonArg || process.env.KTEMA_DAEMON || '', refreshDaemon);
  const { directory: exportDir, digest } = runExport(ktema, daemon);
  say(`export: ${digest}`);

  let artifacts = localArtifacts(ktema);
  if (!artifacts) {
    const existing = await publishedIndex(repo, branch, readToken(), record);
    artifacts = Array.isArray(existing?.artifacts) ? existing.artifacts : [];
  }
  const indexBytes = hubIndex(repo, branch, digest, artifacts);
  const localIndex = join(ktema, '.build', 'corpus', 'index.json');
  writeFileSync(localIndex, indexBytes);
  say(`index: ${localIndex} (${artifacts.length} artifact(s))`);

  if (record) {
    const token = hubToken();
    if (!token) fail('no token to record corpus-board: set CORPUS_HUB_TOKEN, GH_TOKEN, or log in with gh');
    const recorded = await recordHub({ repo, branch, exportDir, indexBytes, digest, token });
    if (take) {
      const url = `https://raw.githubusercontent.com/${repo}/${recorded.sha}/export`;
      say(`taking the recorded export at ${recorded.sha.slice(0, 12)}`);
      takeFrom('', url);
    }
    say(`recorded corpus-board at ${recorded.sha}`);
  } else if (take) {
    say(`taking the export from ${exportDir}`);
    takeFrom(exportDir);
  }

  say(`corpus ${digest}`);
}

await main();
