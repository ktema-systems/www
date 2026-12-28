#!/usr/bin/env sh
#
# Bring up the surfaces this repository serves on this machine, sync the corpus snapshot from the
# ktema checkout, or run the release pipeline from this checkout.
#
#   homepage      this package's own site                       HOME_PORT   (4321)
#   hub           hub/, the pages the corpus renders             CENTER_PORT (4322)
#   space         space/, the corpus as a read-only board       VIEW_PORT   (5277)
#   blog          blog/, the writing                              BLOG_PORT   (4323)
#
# This repository is a view. It owns its documents under hub/src, its blog, and the page
# templates. The corpus snapshot under hub/src/data is committed, so a local build and the CI
# deploy read the same bytes. A plain run serves that snapshot; --sync reaches outside: it runs
# the sibling ktema checkout's export, copies the export into the snapshot, and regenerates Space.
#
# Environment, all optional:
#   NODE          the interpreter to run the servers with, chosen automatically when unset
#   KTEMA_DIR     the ktema checkout a sync reads (../ktema)
#   CORPUS_SOURCE an export directory to copy instead of running ktema's export
#   HOME_PORT, CENTER_PORT, VIEW_PORT, BLOG_PORT  the ports a local run serves on
#   HOME_PAGES_PROJECT, BLOG_PAGES_PROJECT, CENTER_PAGES_PROJECT, DELTA_PAGES_PROJECT
#                 the Cloudflare Pages projects --deploy uploads to
#   CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID  credentials for --deploy; a Wrangler login works too

set -eu

ROOT=$(cd "$(dirname "$0")" && pwd)
cd "$ROOT"

HOME_PORT=${HOME_PORT:-4321}
CENTER_PORT=${CENTER_PORT:-4322}
VIEW_PORT=${VIEW_PORT:-5277}
BLOG_PORT=${BLOG_PORT:-4323}

say() { printf 'run: %s\n' "$*"; }
die() { printf 'run: %s\n' "$*" >&2; exit 1; }

usage() {
  cat <<'USAGE'
run.sh: serve the sites locally, sync the corpus snapshot, or publish from this checkout.

  ./run.sh                 serve the sites from the committed corpus snapshot
  ./run.sh --sync          sync the corpus snapshot and regenerate Space, without servers
  ./run.sh --verify        verify and build all four surfaces, and publish nothing
  ./run.sh --deploy        verify, build, and publish all four surfaces
  ./run.sh --home / --blog serve one surface only
  ./run.sh --help          this text

Publishing is `.github/workflows/ci.yml`, which runs `./run.sh --verify` and publishes from the same
committed snapshot. `--deploy` runs that pipeline from this checkout.
USAGE
}

deploy=0
verify=0
sync=0
home_only=0
blog_only=0
while [ $# -gt 0 ]; do
  case "$1" in
    --deploy) deploy=1 ;;
    --verify) verify=1 ;;
    --sync) sync=1 ;;
    --home) home_only=1 ;;
    --blog) blog_only=1 ;;
    -h | --help) usage; exit 0 ;;
    *) printf 'run: unknown argument %s\n' "$1" >&2; usage >&2; exit 2 ;;
  esac
  shift
done

if [ "$home_only" -eq 1 ] && [ "$blog_only" -eq 1 ]; then
  die '--home serves the homepage and --blog serves the blog; pick one'
fi
if [ "$home_only" -eq 1 ] || [ "$blog_only" -eq 1 ]; then
  [ "$deploy" -eq 0 ] || die '--deploy publishes every surface'
  [ "$verify" -eq 0 ] || die '--verify checks every surface'
  [ "$sync" -eq 0 ] || die '--sync is its own run'
fi
if [ "$verify" -eq 1 ]; then
  [ "$deploy" -eq 0 ] || die '--deploy runs --verify before publishing'
  [ "$sync" -eq 0 ] || die '--sync is its own run'
fi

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

node_bin=
if [ -n "${NODE:-}" ]; then
  [ -x "$NODE" ] || die "NODE=$NODE is not executable"
  meets_floor "$NODE" || die "NODE=$NODE is below the $node_floor this package requires"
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
ASTRO_DISABLE_UPDATE_CHECK=true
export ASTRO_DISABLE_UPDATE_CHECK
say "node $("$node_bin" -v) at $node_bin"

astro=$ROOT/node_modules/.bin/astro
[ -x "$astro" ] || die "this package is not installed: run npm install"

if [ "$sync" -eq 1 ]; then
  npm run corpus:sync || die 'the corpus did not sync'
  exit 0
fi

verify_all() {
  rm -rf dist blog-dist hub-dist space/dist

  say 'testing the shared packages'
  npm run test:packages || die 'the packages tests failed'

  say 'checking the committed corpus snapshot'
  npm run corpus:check || die 'the snapshot or Space is not consistent'

  say 'linting the surfaces'
  npm run lint || die 'the lint check failed'

  say 'checking and building the homepage'
  "$astro" check --root home --minimumFailingSeverity warning || die 'the homepage check failed'
  npm run build:home || die 'the homepage did not build'
  for file in dist/index.html dist/llms.txt dist/index.md; do
    [ -s "$file" ] || die "the homepage build has no $file"
  done

  say 'checking and building the blog'
  npm run check:blog || die 'the blog check or build failed'
  for file in blog-dist/index.html blog-dist/llms.txt; do
    [ -s "$file" ] || die "the blog build has no $file"
  done
  posts=$(find blog-dist -mindepth 2 -name index.md | wc -l | tr -d ' ')
  [ "$posts" -gt 0 ] || die 'the blog build has no post markdown'

  say 'testing the blog build'
  npm run test:blog || die 'the blog build tests failed'

  say 'checking types for the hub'
  "$astro" check --root hub --minimumFailingSeverity warning || die 'the hub check failed'

  say 'building the hub'
  npm run build:hub || die 'the hub did not build'
  for file in hub-dist/index.html hub-dist/llms.txt hub-dist/index.md hub-dist/pages.json; do
    [ -s "$file" ] || die "the hub build has no $file"
  done

  say 'testing the proofs page and the build'
  npm run test:hub || die 'the hub build tests failed'

  [ -x "$ROOT/space/node_modules/.bin/vite" ] || die 'Space is not installed: run (cd space && npm install)'
  say 'testing Space'
  npm run space:test || die 'Space tests failed'

  say 'building Space'
  npm run space:build || die 'Space did not build'
  for file in space/dist/index.html space/dist/_redirects space/dist/projects/corpus.json; do
    [ -s "$file" ] || die "the Space build has no $file"
  done
}

deploy_all() {
  [ -z "$(git status --porcelain)" ] || die '--deploy needs a clean working tree: commit or discard the changes first'
  verify_all

  npx --yes wrangler@4 whoami >/dev/null 2>&1 ||
    die 'Wrangler is not logged in: run `npx wrangler@4 login`, or set CLOUDFLARE_API_TOKEN'

  home_project=${HOME_PAGES_PROJECT:-ktema-www}
  blog_project=${BLOG_PAGES_PROJECT:-ktema-blog}
  hub_project=${CENTER_PAGES_PROJECT:-ktema-corpus-hub}
  viewer_project=${DELTA_PAGES_PROJECT:-ktema-corpus-viewer}

  say "publishing the homepage to Cloudflare Pages ($home_project)"
  npx --yes wrangler@4 pages deploy dist --project-name="$home_project" ||
    die 'the homepage did not publish'
  say "publishing the blog to Cloudflare Pages ($blog_project)"
  npx --yes wrangler@4 pages deploy blog-dist --project-name="$blog_project" ||
    die 'the blog did not publish'
  say "publishing the corpus hub to Cloudflare Pages ($hub_project)"
  npx --yes wrangler@4 pages deploy hub-dist --project-name="$hub_project" ||
    die 'the corpus hub did not publish'
  say "publishing Space to Cloudflare Pages ($viewer_project)"
  (cd space && npx --yes wrangler@4 pages deploy dist --project-name="$viewer_project") ||
    die 'Space did not publish'

  say 'published the homepage, blog, hub, and Space'
}

if [ "$verify" -eq 1 ]; then
  verify_all
  exit 0
fi

if [ "$deploy" -eq 1 ]; then
  deploy_all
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

port_free() {
  if command -v lsof >/dev/null 2>&1; then
    [ -z "$(lsof -ti "tcp:$1" -sTCP:LISTEN 2>/dev/null)" ]
    return
  fi
  node -e 'const s=require("net").createServer();s.once("error",()=>process.exit(1));s.listen(Number(process.argv[1]),"127.0.0.1",()=>s.close(()=>process.exit(0)))' "$1" 2>/dev/null
}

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

astro_lock() {
  dir=$1
  lock=$dir/.astro/dev.json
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

clear_state() {
  for spec in "$HOME_PORT:HOME_PORT" "$CENTER_PORT:CENTER_PORT" \
              "$VIEW_PORT:VIEW_PORT" "$BLOG_PORT:BLOG_PORT"; do
    take_port "${spec%%:*}" "${spec#*:}"
  done
  for dir in "$ROOT/home" "$ROOT/hub" "$ROOT/blog"; do
    astro_lock "$dir"
    rm -rf "$dir/.astro"
  done
}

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

start_check() {
  say "watching diagnostics for $1"
  "$astro" check --root "$1" --watch --preserveWatchOutput &
  pids="$pids $!"
}

if [ "$home_only" -eq 1 ]; then
  take_port "$HOME_PORT" HOME_PORT
  astro_lock "$ROOT/home"
  say "the homepage is on http://localhost:$HOME_PORT"
  "$astro" dev --root home --port "$HOME_PORT" &
  pids="$pids $!"
  start_check home
  wait_for "http://localhost:$HOME_PORT/"
  cat <<SUMMARY

  homepage       http://localhost:$HOME_PORT

  Ctrl-C stops the server this run started.

SUMMARY
  wait
  exit 0
fi

if [ "$blog_only" -eq 1 ]; then
  take_port "$BLOG_PORT" BLOG_PORT
  astro_lock "$ROOT/blog"
  say "the blog is on http://localhost:$BLOG_PORT"
  "$astro" dev --root blog --port "$BLOG_PORT" &
  pids="$pids $!"
  start_check blog
  wait_for "http://localhost:$BLOG_PORT/"
  cat <<SUMMARY

  blog           http://localhost:$BLOG_PORT

  Ctrl-C stops the server this run started.

SUMMARY
  wait
  exit 0
fi

clear_state

say 'serving the committed corpus snapshot; ./run.sh --sync refreshes it from ktema'

[ -x "$ROOT/space/node_modules/.bin/vite" ] || die 'Space is not installed: run (cd space && npm install)'

say 'building Space'
npm run space:build || die 'Space did not build'

take_port "$VIEW_PORT" VIEW_PORT
(cd space && exec ./node_modules/.bin/vite preview --port "$VIEW_PORT" --strictPort) &
pids="$pids $!"
wait_for "http://localhost:$VIEW_PORT/"

take_port "$HOME_PORT" HOME_PORT
astro_lock "$ROOT/home"
"$astro" dev --root home --port "$HOME_PORT" &
pids="$pids $!"
wait_for "http://localhost:$HOME_PORT/"

take_port "$CENTER_PORT" CENTER_PORT
astro_lock "$ROOT/hub"
PUBLIC_DELTA_URL="http://localhost:$VIEW_PORT/" PUBLIC_CENTER_URL="http://localhost:$VIEW_PORT/" CORPUS_SYNCED=1 \
  "$astro" dev --root hub --port "$CENTER_PORT" &
pids="$pids $!"
wait_for "http://localhost:$CENTER_PORT/"

take_port "$BLOG_PORT" BLOG_PORT
astro_lock "$ROOT/blog"
"$astro" dev --root blog --port "$BLOG_PORT" &
pids="$pids $!"
wait_for "http://localhost:$BLOG_PORT/"

start_check home
start_check hub
start_check blog

cat <<SUMMARY

  homepage       http://localhost:$HOME_PORT
  hub            http://localhost:$CENTER_PORT
  space          http://localhost:$VIEW_PORT
  blog           http://localhost:$BLOG_PORT

  Ctrl-C stops the servers this run started. ./run.sh --sync refreshes the snapshot from ktema.

SUMMARY

wait
