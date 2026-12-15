#!/usr/bin/env sh
#
# Bring up every surface this repository publishes on this machine, sync the corpus locally from
# the ktema checkout, or publish both renderings to the web.
#
#   homepage      this package's own site                       HOME_PORT   (4321)
#   corpus hub    demo/, the pages the corpus renders            CENTER_PORT (4322)
#   delta demo    Delta shown as Delta, the exhibition board  DEMO_PORT   (5276)
#   corpus        Ktema Systems' records, `--board corpus`     VIEW_PORT   (5277)
#   blog          blog/, the writing                              BLOG_PORT   (4323)
#
# The two cockpits are one application. Delta is the viewer stack, and the delta demo is Delta
# shown as itself. The Corpus app is Delta's first customer: Ktema Systems' own records, served.
# Both are up, so a reader can compare what the application is with what it does for a customer.
#
# The deploy boundary: a plain run and `--sync` stay local. They never commit to corpus-board and
# never publish to Cloudflare Pages. Only `--deploy` records the corpus and publishes every
# surface; `--sync --deploy` is the same as `--deploy`.
#
# A plain run does the local corpus work when a ktema checkout is present at KTEMA_DIR (default
# ../ktema): it exports the corpus, takes that export into both renderings, builds the hub, and
# serves the local surfaces. Without a ktema checkout it keeps the existing source behavior: it
# takes from CORPUS_SOURCE, CORPUS_URL, or the published export, and serves.
#
# `--sync` stops after the local corpus work: export from ktema, take, build, and exit. It starts
# no servers.
#
# `--deploy` is the full release. From whatever state this checkout is in, it exports the corpus
# when a ktema checkout is present (or takes the named published export), takes it into both
# renderings, records it in corpus-board, rebuilds and checks all four sites, and publishes them
# to their Cloudflare Pages projects: the homepage, the blog, the corpus hub, and the viewer.
# With a ktema checkout the record step needs GH_TOKEN, or `gh auth token`; publishing needs a
# Wrangler login or CLOUDFLARE_API_TOKEN. Without a ktema checkout it takes CORPUS_SOURCE,
# CORPUS_URL, or the published export. It binds no port and starts no server.
#
# The builds are the cockpit's dist-demo, because that is the build the hub names in its links;
# --rebuild rebuilds them first, and a checkout without one is built on the first run.
# A host that already serves one can be named with DELTA_URL, and then none is started here.
# Ctrl-C stops the servers this run started.
#
# Environment, all optional:
#   NODE          the interpreter to run the servers with, chosen automatically when unset
#   KTEMA_DIR     the ktema checkout local corpus work exports from (../ktema)
#   GH_TOKEN      the token record.mjs deposits with; when unset, --deploy asks `gh auth token`
#   HOME_PORT     the homepage's port
#   CENTER_PORT   the corpus hub's port
#   DEMO_PORT     the delta demo's port
#   VIEW_PORT     the Corpus app's port
#   BLOG_PORT     the blog's port
#   DELTA_DIR     a cockpit checkout, relative to this repository (../kletos/apps/delta)
#   DELTA_URL     a cockpit this host is not serving; none is started here
#   CORPUS_URL    the published export, used when no ktema checkout or CORPUS_SOURCE is present
#   CORPUS_SOURCE an export beside this checkout, which overrides CORPUS_URL

set -eu

ROOT=$(cd "$(dirname "$0")" && pwd)
cd "$ROOT"

HOME_PORT=${HOME_PORT:-4321}
CENTER_PORT=${CENTER_PORT:-4322}
DEMO_PORT=${DEMO_PORT:-5276}
VIEW_PORT=${VIEW_PORT:-5277}
BLOG_PORT=${BLOG_PORT:-4323}
DELTA_DIR=${DELTA_DIR:-../kletos/apps/delta}
KTEMA_DIR=${KTEMA_DIR:-../ktema}

say() { printf 'run: %s\n' "$*"; }
die() { printf 'run: %s\n' "$*" >&2; exit 1; }

usage() {
  cat <<'USAGE'
run.sh: every surface this repository publishes, here or on the web.

  ./run.sh                     sync the corpus locally from ktema (export, take, build) and serve the local surfaces; no deploy
  ./run.sh --sync              sync the corpus locally only (export, take, build), no servers, no deploy
  ./run.sh --deploy            export, record and publish every surface: homepage, blog, hub and viewer
  ./run.sh --sync --deploy     the same as --deploy
  ./run.sh --home / --blog     serve one surface only
  ./run.sh --rebuild           rebuild the cockpits before serving
  ./run.sh --board NAME        serve that board instead of the exhibition, through the cockpit's launcher
  ./run.sh --brand NAME        the name the board's cockpit goes by
  ./run.sh --help              this text

--delta and --web belong to the cockpit's own launcher, and this one points there.

The deploy boundary: a plain run and --sync never commit to corpus-board and never publish to
Cloudflare Pages. Only --deploy (alone or with --sync) records the corpus and publishes all four
sites.

Environment, all optional:
  NODE           the interpreter to run the servers with, chosen automatically when unset
  KTEMA_DIR      the ktema checkout local corpus work exports from (default ../ktema)
  GH_TOKEN       the token record.mjs deposits with; when unset, --deploy asks `gh auth token`
  CORPUS_SOURCE  an export beside this checkout; used when no ktema checkout is present, and by --deploy without one
  CORPUS_URL     the published export used when no ktema checkout or CORPUS_SOURCE is present
  DELTA_DIR      a cockpit checkout, relative to this repository (../kletos/apps/delta)
  DELTA_URL      a cockpit this host is not serving; none is started here
  HOME_PAGES_PROJECT (ktema-www), BLOG_PAGES_PROJECT (ktema-blog),
  CENTER_PAGES_PROJECT (ktema-corpus-hub), DELTA_PAGES_PROJECT (ktema-corpus-viewer)
  name the Cloudflare Pages projects --deploy uploads to
  HOME_PORT (4321), CENTER_PORT (4322), DEMO_PORT (5276), VIEW_PORT (5277),
  BLOG_PORT (4323) name the ports a local run serves on.

A run stops every process on a port it needs, clears the Astro dev state, and then
starts: a server an earlier run left is never the one served.
USAGE
}

rebuild=0
deploy=0
sync=0
home_only=0
blog_only=0
board=
brand=
while [ $# -gt 0 ]; do
  case "$1" in
    --rebuild) rebuild=1 ;;
    --deploy) deploy=1 ;;
    --sync) sync=1 ;;
    --home) home_only=1 ;;
    --blog) blog_only=1 ;;
    # The viewer is what this launcher already serves, and the board is how another one is drawn here. Naming the
    # viewer's own launcher in this one is a command for the other tree, and it is answered where it can be followed.
    --delta | --web)
      die "--delta and --web are the viewer's own launcher: (cd $(dirname "$(dirname "$DELTA_DIR")") && ./run.sh --delta --web); here, --board NAME draws a board"
      ;;
    --board)
      [ $# -ge 2 ] || die '--board wants a name: --board corpus'
      board=$2
      shift
      ;;
    --brand)
      [ $# -ge 2 ] || die '--brand wants a name: --brand Acme'
      brand=$2
      shift
      ;;
    -h | --help) usage; exit 0 ;;
    *) printf 'run: unknown argument %s\n' "$1" >&2; usage >&2; exit 2 ;;
  esac
  shift
done

# --home and --blog are the smallest runs there are, so each refuses the modes that would do more
# than serve one surface. Checked here rather than where the work starts, because a deploy is
# answered earlier.
if [ "$home_only" -eq 1 ] && [ "$blog_only" -eq 1 ]; then
  die '--home serves the homepage and --blog serves the blog; pick one'
fi
if [ "$home_only" -eq 1 ]; then
  [ "$deploy" -eq 0 ] || die '--home serves the homepage; --deploy is its own run'
  [ "$sync" -eq 0 ] || die '--home serves the homepage; --sync is its own run'
  [ -z "$board" ] || die '--home serves the homepage; --board needs the cockpit at its side'
  [ -z "$brand" ] || die '--home serves the homepage; --brand names the cockpit'
fi
if [ "$blog_only" -eq 1 ]; then
  [ "$deploy" -eq 0 ] || die '--blog serves the blog; --deploy is its own run'
  [ "$sync" -eq 0 ] || die '--blog serves the blog; --sync is its own run'
  [ -z "$board" ] || die '--blog serves the blog; --board needs the cockpit at its side'
  [ -z "$brand" ] || die '--blog serves the blog; --brand names the cockpit'
fi
if [ "$sync" -eq 1 ]; then
  [ -z "$board" ] || die '--sync syncs the corpus itself; a board is what a local run draws with --board'
  [ -z "$brand" ] || die '--sync syncs the corpus itself; --brand names a viewer a local run starts'
fi

# Astro refuses to start below the Node floor this package declares, and an unchecked run
# repeats that refusal once per surface. The interpreter is resolved here, once, and every
# child inherits it through PATH, so the whole run agrees on one version.
node_floor=$(sed -n 's/.*"node": *">=\([0-9][0-9.]*\)".*/\1/p' package.json | head -1)
[ -n "$node_floor" ] || die "package.json declares no engines.node floor to check against"

meets_floor() {
  "$1" -e "
    const floor = '$node_floor'.split('.').map(Number);
    const have = process.versions.node.split('.').map(Number);
    for (let i = 0; i < 3; i += 1) {
      if (have[i] !== floor[i]) process.exit(have[i] > floor[i] ? 0 : 1);
    }
    process.exit(0);
  " >/dev/null 2>&1
}

# PATH first, then where a version manager or a package manager leaves one; NODE overrides
# both and is refused rather than silently replaced.
node_bin=
if [ -n "${NODE:-}" ]; then
  [ -x "$NODE" ] || die "NODE=$NODE is not executable"
  meets_floor "$NODE" || die "NODE=$NODE is $("$NODE" -v 2>/dev/null), below the $node_floor this package requires"
  node_bin=$NODE
else
  for candidate in "$(command -v node 2>/dev/null || true)" \
                   "$HOME"/.nvm/versions/node/*/bin/node \
                   /opt/homebrew/bin/node /usr/local/bin/node; do
    [ -x "$candidate" ] 2>/dev/null || continue
    if meets_floor "$candidate"; then
      node_bin=$candidate
      break
    fi
  done
fi
[ -n "$node_bin" ] || die "no node at or above $node_floor was found: install one, or set NODE to its path"
PATH=$(dirname "$node_bin"):$PATH
export PATH
# The update check writes .astro/settings.json at startup; the dev watcher reads that write
# as a config change and restarts in place, which can leave the content layer unloaded.
ASTRO_DISABLE_UPDATE_CHECK=true
export ASTRO_DISABLE_UPDATE_CHECK
say "node $("$node_bin" -v) at $node_bin"

astro=$ROOT/node_modules/.bin/astro
[ -x "$astro" ] || die "this package is not installed: run npm install"

# The corpus this repository publishes to. A deploy takes it by name rather than asking for one.
published=${CORPUS_URL:-https://raw.githubusercontent.com/ktema-systems/corpus-board/main/export}

# A ktema checkout supplies the corpus locally. Its presence is the directory with the export
# script; a directory that is not a ktema checkout is refused rather than treated as missing.
ktema=0
if [ "$home_only" -eq 0 ] && [ "$blog_only" -eq 0 ] && [ -d "$KTEMA_DIR" ]; then
  [ -f "$KTEMA_DIR/corpus/assembly/export.sh" ] ||
    die "$KTEMA_DIR/corpus/assembly/export.sh is missing: $KTEMA_DIR is not a ktema checkout"
  ktema=1
fi

# The local corpus work shared by a plain run and --sync: export from ktema, take the export into
# both renderings, and build the hub. Nothing here records to corpus-board or publishes.
sync_local() {
  say "exporting the corpus in $KTEMA_DIR"
  (cd "$KTEMA_DIR" && ./corpus/assembly/export.sh) || die "the corpus did not export"

  say "taking the corpus from $KTEMA_DIR/.build/corpus/export"
  CORPUS_SOURCE="$KTEMA_DIR/.build/corpus/export" node tools/demo.mjs take ||
    die 'the corpus could not be taken into both renderings'

  say "building the hub"
  npm run build:demo || die "the hub did not build"

  digest=$(node -e 'const fs=require("node:fs");const d=JSON.parse(fs.readFileSync(process.argv[1],"utf8")).digest ?? "";process.stdout.write(String(d))' "$KTEMA_DIR/.build/corpus/export/corpus.json") ||
    die "could not read the digest from $KTEMA_DIR/.build/corpus/export/corpus.json"
  [ -n "$digest" ] || die "the export states no digest: $KTEMA_DIR/.build/corpus/export/corpus.json"
  say "corpus digest $digest"
  say "synced the corpus from $KTEMA_DIR"
}

# record.mjs commits to corpus-board, so it runs only on --deploy, with GH_TOKEN from the
# environment or `gh auth token` when unset.
record_corpus() {
  [ -f "$KTEMA_DIR/corpus/assembly/record.mjs" ] ||
    die "$KTEMA_DIR/corpus/assembly/record.mjs is missing: $KTEMA_DIR is not a ktema checkout"
  if [ -z "${GH_TOKEN:-}" ]; then
    command -v gh >/dev/null 2>&1 || die "GH_TOKEN is unset and gh is not installed: install gh, or set GH_TOKEN"
    GH_TOKEN=$(gh auth token 2>/dev/null) || die "GH_TOKEN is unset and 'gh auth token' failed: run gh auth login, or set GH_TOKEN"
    [ -n "$GH_TOKEN" ] || die "GH_TOKEN is unset and 'gh auth token' printed nothing: run gh auth login, or set GH_TOKEN"
  fi
  export GH_TOKEN
  say "recording the corpus in the hub"
  (cd "$KTEMA_DIR" && node corpus/assembly/record.mjs) || die "the corpus did not record"
}

# --deploy is the only mode that records to corpus-board and publishes. It rebuilds and checks
# every surface before the first upload, so a failure stops the run before a deployment goes out.
# Answered here rather than at the bottom of the file so a deploy never binds a port or starts a
# server. --sync --deploy lands here too, so the two flags do the deploy once.
deploy_all() {
  [ -z "$board" ] || die '--deploy publishes every surface; a board is what a local run draws with --board'
  [ -z "$brand" ] || die '--deploy publishes every surface; --brand names a viewer a local run starts'
  [ -d "$DELTA_DIR" ] || die "no cockpit at $DELTA_DIR: set DELTA_DIR to a cockpit checkout"
  [ -f "$DELTA_DIR/package.json" ] || die "no package.json at $DELTA_DIR: set DELTA_DIR to a cockpit checkout"
  [ -x "$DELTA_DIR/node_modules/.bin/vite" ] || die "the cockpit at $DELTA_DIR is not installed: run npm install there"

  if [ "$ktema" -eq 1 ]; then
    [ -f "$KTEMA_DIR/corpus/assembly/record.mjs" ] ||
      die "$KTEMA_DIR/corpus/assembly/record.mjs is missing: $KTEMA_DIR is not a ktema checkout"
    if [ -z "${GH_TOKEN:-}" ]; then
      command -v gh >/dev/null 2>&1 || die "GH_TOKEN is unset and gh is not installed: install gh, or set GH_TOKEN"
      GH_TOKEN=$(gh auth token 2>/dev/null) || die "GH_TOKEN is unset and 'gh auth token' failed: run gh auth login, or set GH_TOKEN"
      [ -n "$GH_TOKEN" ] || die "GH_TOKEN is unset and 'gh auth token' printed nothing: run gh auth login, or set GH_TOKEN"
      export GH_TOKEN
    fi
  fi

  npx --yes wrangler@4 whoami >/dev/null 2>&1 ||
    die 'Wrangler is not logged in: run `npx wrangler@4 login`, or set CLOUDFLARE_API_TOKEN'

  if [ "$ktema" -eq 1 ]; then
    say "exporting the corpus in $KTEMA_DIR"
    (cd "$KTEMA_DIR" && ./corpus/assembly/export.sh) || die "the corpus did not export"
    CORPUS_SOURCE="$KTEMA_DIR/.build/corpus/export"
    export CORPUS_SOURCE
    unset CORPUS_URL
  else
    CORPUS_URL="${CORPUS_SOURCE:-${CORPUS_URL:-$published}}"
    export CORPUS_URL
    say "taking the corpus from $CORPUS_URL"
  fi

  rm -rf dist blog-dist demo-dist

  say "taking the corpus"
  node tools/demo.mjs take || die "the corpus could not be taken"

  say "testing the shared packages"
  npm run test:packages || die "the packages tests failed"

  say "checking and building the homepage"
  "$astro" check || die "the homepage check failed"
  npm run build || die "the homepage did not build"
  for file in dist/index.html dist/llms.txt dist/index.md; do
    [ -s "$file" ] || die "the homepage build has no $file"
  done

  say "checking and building the blog"
  npm run check:blog || die "the blog check or build failed"
  for file in blog-dist/index.html blog-dist/llms.txt; do
    [ -s "$file" ] || die "the blog build has no $file"
  done
  posts=$(find blog-dist -mindepth 2 -name index.md | wc -l | tr -d ' ')
  [ "$posts" -gt 0 ] || die "the blog build has no post markdown"

  say "checking and building the hub"
  "$astro" check --root demo || die "the hub check failed"
  npm run corpus:check || die "the hub is not the corpus"
  npm run build:demo || die "the hub did not build"
  for file in demo-dist/index.html demo-dist/llms.txt demo-dist/index.md demo-dist/pages.json; do
    [ -s "$file" ] || die "the hub build has no $file"
  done
  npm run test:demo || die "the hub build tests failed"

  if [ "$ktema" -eq 1 ]; then
    record_corpus
  fi

  say "publishing the corpus hub and the viewer"
  node tools/demo.mjs publish || die "the hub or the viewer did not publish"

  home_project=${HOME_PAGES_PROJECT:-ktema-www}
  blog_project=${BLOG_PAGES_PROJECT:-ktema-blog}
  say "uploading dist to Cloudflare Pages ($home_project)"
  npx --yes wrangler@4 pages deploy dist --project-name="$home_project" --commit-dirty=true ||
    die "the homepage did not publish"
  say "uploading blog-dist to Cloudflare Pages ($blog_project)"
  npx --yes wrangler@4 pages deploy blog-dist --project-name="$blog_project" --commit-dirty=true ||
    die "the blog did not publish"

  say "published the homepage, blog, corpus hub and viewer"
}

if [ "$deploy" -eq 1 ]; then
  deploy_all
  exit 0
fi

# --sync is local-only: export, take, build, then exit. No record.mjs, no publish, no servers.
if [ "$sync" -eq 1 ]; then
  [ "$ktema" -eq 1 ] || die "no ktema checkout at $KTEMA_DIR: set KTEMA_DIR to the ktema repository"
  sync_local
  exit 0
fi

pids=
stop() {
  for pid in $pids; do
    kill "$pid" 2>/dev/null || true
  done
}
trap 'stop' EXIT
trap 'exit 130' INT TERM

# A bound socket tells the truth a file check cannot: another checkout of this site
# holding 4321 is the common case, and it is the one that would be served instead.
# lsof is asked first because a listener on ::1 is invisible to a socket bound to 127.0.0.1,
# and astro dev listens on localhost, which resolves to ::1 on this platform.
port_free() {
  if command -v lsof >/dev/null 2>&1; then
    [ -z "$(lsof -ti "tcp:$1" -sTCP:LISTEN 2>/dev/null)" ]
    return
  fi
  node -e 'const s=require("net").createServer();s.once("error",()=>process.exit(1));s.listen(Number(process.argv[1]),"127.0.0.1",()=>s.close(()=>process.exit(0)))' "$1" 2>/dev/null
}

# A port another checkout holds is a person's work in progress, and a run still takes it: the
# servers it starts must be the ones it made, not the last run's.
take_port() {
  port_free "$1" && return 0
  for pid in $(lsof -ti "tcp:$1" -sTCP:LISTEN 2>/dev/null || true); do
    say "port $1 was held by $pid: $(ps -o command= -p "$pid" 2>/dev/null | cut -c1-64); stopping it"
    kill "$pid" 2>/dev/null || true
  done
  tries=0
  while ! port_free "$1" && [ "$tries" -lt 50 ]; do
    sleep 0.1
    tries=$((tries + 1))
  done
  if ! port_free "$1"; then
    for pid in $(lsof -ti "tcp:$1" -sTCP:LISTEN 2>/dev/null || true); do kill -KILL "$pid" 2>/dev/null || true; done
    sleep 0.2
  fi
  port_free "$1" || die "port $1 is still held: $2"
}

# astro keeps one dev server per checkout and records it in .astro/dev.json. A record left by a
# run that died blocks the next one with a message about a server that is not there, so a dead
# pid is cleared here; a live one is stopped with the rest.
astro_lock() {
  lock=$ROOT/.astro/dev.json
  [ -f "$lock" ] || return 0
  pid=$(sed -n 's/.*"pid": *\([0-9][0-9]*\).*/\1/p' "$lock" | head -1)
  [ -n "$pid" ] || return 0
  if kill -0 "$pid" 2>/dev/null; then
    say "stopping the astro dev server this checkout already has: pid $pid"
    kill "$pid" 2>/dev/null || true
    sleep 0.4
  fi
  rm -f "$lock"
  return 0
}

# A run clears what an earlier run left: every listener on the ports this run uses, the Astro dev
# record this checkout wrote, and the dev caches that would otherwise be read as this run's.
clear_state() {
  for spec in "$HOME_PORT:HOME_PORT" "$CENTER_PORT:CENTER_PORT" "$DEMO_PORT:DEMO_PORT" \
              "$VIEW_PORT:VIEW_PORT" "$BLOG_PORT:BLOG_PORT"; do
    take_port "${spec%%:*}" "${spec#*:}"
  done
  astro_lock
  for dir in "$ROOT" "$ROOT/demo" "$ROOT/blog"; do
    rm -rf "$dir/.astro"
  done
}

# A preview server answers in under a second; a cockpit's dev server starts a sim beside it and can take a minute on a
# cold cache. The wait is long enough for that and ends in a message rather than in a run that looks like it started.
wait_for() {
  command -v curl >/dev/null 2>&1 || return 0
  tries=0
  while [ "$tries" -lt 240 ]; do
    if curl -fsS -o /dev/null --max-time 2 "$1" >/dev/null 2>&1; then return 0; fi
    tries=$((tries + 1))
    sleep 0.5
  done
  die "$1 did not answer after 120s: its log above says why"
}

# The homepage alone: one surface, no cockpit checkout, no corpus take, and no other port. It
# is what a person asks for while another tree is being built or deployed next to this one.
if [ "$home_only" -eq 1 ]; then
  take_port "$HOME_PORT" HOME_PORT
  astro_lock
  say "the homepage is on http://localhost:$HOME_PORT"
  "$astro" dev --port "$HOME_PORT" &
  pids="$pids $!"
  wait_for "http://localhost:$HOME_PORT/"

  cat <<SUMMARY

  homepage       http://localhost:$HOME_PORT

  Ctrl-C stops the server this run started. ./run.sh without --home adds the corpus hub,
  the blog, the demo and the Corpus app.

SUMMARY
  wait
  exit 0
fi

# The blog alone: one surface, no cockpit checkout, no corpus take, and no other port. It is the
# fastest way to read the writing beside the hub's shared chrome and sheets.
if [ "$blog_only" -eq 1 ]; then
  take_port "$BLOG_PORT" BLOG_PORT
  astro_lock
  say "the blog is on http://localhost:$BLOG_PORT"
  "$astro" dev --root blog --port "$BLOG_PORT" &
  pids="$pids $!"
  wait_for "http://localhost:$BLOG_PORT/"

  cat <<SUMMARY

  blog           http://localhost:$BLOG_PORT

  Ctrl-C stops the server this run started. ./run.sh without --blog adds the homepage,
  the corpus hub, the demo and the Corpus app.

SUMMARY
  wait
  exit 0
fi



# The full run clears what an earlier run left before it takes the corpus, so the ports and the
# dev state are this run's rather than the last one's.
clear_state

delta_url=${DELTA_URL:-}
demo_url=
own_delta=0

# A local run takes its corpus from the ktema checkout when one is present, which means export,
# take, and build the hub. Without one it keeps the existing source behavior: the published
# export, or the export a producer names with CORPUS_SOURCE. The take runs before anything is
# served, so a page is never drawn from the copy an earlier take left behind.
if [ "$ktema" -eq 1 ]; then
  sync_local
else
  corpus_at=${CORPUS_SOURCE:-${CORPUS_URL:-$published}}
  say "taking the corpus from $corpus_at"
  CORPUS_URL="$corpus_at" node tools/demo.mjs take || die 'the corpus could not be taken into both renderings'
fi

# Both cockpits come from one checkout, so the build is made once and served twice: the demo on the exhibition board
# and the Corpus app on the corpus board. The board and the record it reads are files the cockpit's own launcher serves
# and a demonstration build does not carry, so the corpus board is started there rather than here.
if [ -n "$delta_url" ]; then
  delta_url=$(printf '%s' "$delta_url" | sed 's#/*$##')
  demo_url=$delta_url
else
  [ -x "$DELTA_DIR/node_modules/.bin/vite" ] ||
    die "no cockpit at $DELTA_DIR: run npm install there, or set DELTA_DIR or DELTA_URL"

  if [ "$rebuild" -eq 1 ] || [ ! -f "$DELTA_DIR/dist-demo/index.html" ]; then
    say "building the cockpit"
    (cd "$DELTA_DIR" && npm run build:demo) || die "the cockpit did not build"
  fi

  take_port "$DEMO_PORT" DEMO_PORT
  demo_url="http://localhost:$DEMO_PORT"
  (cd "$DELTA_DIR" && DELTA_DEMO=1 exec ./node_modules/.bin/vite preview --port "$DEMO_PORT" --strictPort) &
  pids="$pids $!"
  own_delta=1
fi

# The Corpus app is the same build under the corpus board. A board that is not the corpus is what `--board` names, and
# it is served here in its place: a run draws one board, so the two are never confused about which corpus is on screen.
view_board=${board:-corpus}
launcher=$(cd "$DELTA_DIR/../.." && pwd)
if [ -x "$launcher/run.sh" ]; then
  take_port "$VIEW_PORT" VIEW_PORT
  set -- --delta --web --board "$view_board"
  [ -n "$brand" ] && set -- "$@" --brand "$brand"
  say "the Corpus app draws the $view_board board, on http://localhost:$VIEW_PORT"
  (cd "$launcher" && KLET_WEB_PORT="$VIEW_PORT" DELTA_SITE="http://localhost:$CENTER_PORT" exec ./run.sh "$@") &
  pids="$pids $!"
else
  say "no cockpit launcher at $launcher: $view_board is not served here"
fi

[ "$own_delta" -eq 1 ] && wait_for "$demo_url"

take_port "$HOME_PORT" HOME_PORT
astro_lock
"$astro" dev --port "$HOME_PORT" &
pids="$pids $!"
wait_for "http://localhost:$HOME_PORT/"

take_port "$CENTER_PORT" CENTER_PORT
PUBLIC_DELTA_URL="http://localhost:$VIEW_PORT/" "$astro" dev --root demo --port "$CENTER_PORT" &
pids="$pids $!"
wait_for "http://localhost:$CENTER_PORT/"

take_port "$BLOG_PORT" BLOG_PORT
"$astro" dev --root blog --port "$BLOG_PORT" &
pids="$pids $!"
wait_for "http://localhost:$BLOG_PORT/"

cat <<SUMMARY

  homepage       http://localhost:$HOME_PORT
  corpus hub     http://localhost:$CENTER_PORT
  delta demo     ${demo_url:-not served: DELTA_URL names one}
  corpus         http://localhost:$VIEW_PORT  (board: $view_board)
  blog           http://localhost:$BLOG_PORT

  Ctrl-C stops the servers this run started. --deploy publishes both renderings instead.

SUMMARY

wait
