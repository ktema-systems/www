#!/usr/bin/env bash
# The media the site publishes by reference.
#
# The corpus records what a run measured. This lists the bytes a run produced:
# the bundle a partner links, the cut video of a demo, the raw medium log a bench
# run wrote. Those live outside git, and a reader who is told a url and a digest
# can fetch one and check it without the repository holding it.
#
# The publication channel and its addresses belong to this repository. `KTEMA_DIR`
# names the product checkout whose `out/` holds the files; without it the committed
# manifest is what the build reads.
#
# Usage:
#   tools/published.sh [out.json] [--base URL]
#
# The rows are written in one order every run, so two syncs over one tree produce
# the same file. A demo states its latest take only.

set -euo pipefail

SITE=$(cd "$(dirname "$0")/.." && pwd)
KTEMA=${KTEMA_DIR:-$(cd "$SITE/../ktema" && pwd)}
OUT=${1:-$SITE/hub/src/data/published.json}
if [ $# -gt 0 ]; then shift; fi

[ -d "$KTEMA/corpus/out" ] || {
    echo "published.sh: no $KTEMA/corpus/out: set KTEMA_DIR to a product checkout" >&2
    exit 1
}

# Where a reader fetches from. A release asset is the default because it is where
# the files this names are published; a caller mirrors them elsewhere and passes
# its own.
BASE=${KTEMA_ARTIFACT_BASE:-https://github.com/ktema-systems/ktema-hub/releases/download/v0}
while [ $# -gt 0 ]; do
    case "$1" in
        --base) BASE=${2:-}; shift 2 ;;
        *) echo "published.sh: unknown option: $1" >&2; exit 2 ;;
    esac
done

digest_of() {
    if command -v sha256sum >/dev/null 2>&1; then
        sha256sum "$1" | awk '{print "sha256:" $1}'
    else
        shasum -a 256 "$1" | awk '{print "sha256:" $1}'
    fi
}

# Rows are built as one JSON array by python so quoting is not a thing this script
# does by hand. The list of candidates is passed in, not walked from python.
rows=$(mktemp)
trap 'rm -f "$rows"' EXIT
: >"$rows"

add() {
    # kind, name, local path, signature (a path inside the file, or -)
    local kind=$1 name=$2 path=$3 sig=$4
    [ -f "$path" ] || return 0
    local sha sig_field
    sha=$(digest_of "$path")
    if [ "$sig" != "-" ]; then
        # A bundle carries its signature inside itself, so the row states the member
        # rather than a file beside it that a recipient never receives.
        tar tzf "$path" 2>/dev/null | grep -qx ".*/$sig" \
            || { echo "published.sh: $(basename "$path") carries no $sig" >&2; exit 1; }
        sig_field=$(printf '"signature":"%s",' "$sig")
    else
        sig_field=""
    fi
    printf '{"kind":"%s","name":"%s","url":"%s/%s","sha256":"%s",%s"bytes":%s}\n' \
        "$kind" "$name" "$BASE" "$name" "$sha" "$sig_field" "$(wc -c <"$path" | tr -d ' ')" \
        >>"$rows"
}

# A trial build is sent on request under the evaluation terms the trial page
# states, so it is not a published asset. A deployment that decides to publish
# one sets KTEMA_PUBLISH_BUNDLE=1.
for archive in "$KTEMA"/deliver/ktema-*.tar.gz; do
    [ -f "$archive" ] || continue
    [ "${KTEMA_PUBLISH_BUNDLE:-0}" = 1 ] || continue
    add bundle "$(basename "$archive")" "$archive" SHA256SUMS.sig
done

# A demo's cut video, the latest take per package.
for package in "$KTEMA"/corpus/out/demo/*/; do
    [ -d "$package" ] || continue
    name=$(basename "$package")
    latest=$(find "$package" -name 'final.mp4' 2>/dev/null | sort | tail -1 || true)
    [ -n "$latest" ] || latest=$(find "$package" -name 'demo.mp4' 2>/dev/null | sort | tail -1 || true)
    [ -n "$latest" ] || continue
    add demo "$name-$(basename "$(dirname "$latest")").mp4" "$latest" -
done

# A bench run's raw medium log, which is what the peer comparison reads.
for log in "$KTEMA"/corpus/out/bench/medium-*.txt; do
    [ -f "$log" ] || continue
    add bench "$(basename "$log")" "$log" -
done

python3 - "$rows" "$OUT" <<'PY'
import json, sys

rows_path, out_path = sys.argv[1], sys.argv[2]
rows = []
for line in open(rows_path):
    line = line.strip()
    if line:
        rows.append(json.loads(line))

# One order every run: kind, then name. The order a walk finds files in is a
# property of the file system, not of what this states.
rows.sort(key=lambda r: (r["kind"], r["name"]))

# A name appears once. Two files with one name is a collision a reader cannot
# resolve, and publishing both would make which one they get depend on the order.
seen = {}
for row in rows:
    if row["name"] in seen:
        sys.exit("published.sh: two artifacts share the name %s" % row["name"])
    seen[row["name"]] = row

with open(out_path, "w") as f:
    json.dump(rows, f, indent=2)
    f.write("\n")
print("  %d artifact(s): %s" % (
    len(rows),
    ", ".join("%d %s" % (sum(1 for r in rows if r["kind"] == k), k)
              for k in ("bundle", "demo", "bench") if any(r["kind"] == k for r in rows)),
))
PY
