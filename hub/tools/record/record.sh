#!/usr/bin/env bash
# Re-record the demo center's runs: one cast per run, a still to commit, and a video to the
# bucket. Nothing large is kept here, so the still, the address and the run document are what
# record a run, and this script is what makes it reproducible.
#
# Usage: hub/tools/record/record.sh [--upload] [name ...]
#
# With no names every proof is recorded. --upload (or UPLOAD=1) puts each video in the R2
# bucket and prints the URL that replaces the proof's `video` in hub/src/posts/runs/<name>.md.
# KTEMA_DIR points at the engine checkout; the default is the sibling ../ktema of this
# repository.
set -euo pipefail

here=$(cd "$(dirname "$0")" && pwd)
repo=$(git -C "$here" rev-parse --show-toplevel)
ktema=${KTEMA_DIR:-$repo/../ktema}
export KTEMA_DIR="$ktema"

# The bucket a run's video is published in, and the host it is served from. A deployment
# that owns another bucket sets both.
bucket=${R2_BUCKET:-ktema-demo-media}
host=${R2_HOST:-https://pub-836aff2583c345ec8edfbd9fc6083ef0.r2.dev}

if ! command -v ffmpeg >/dev/null 2>&1; then
    echo "need ffmpeg to render the still and the video" >&2
    exit 1
fi

if ! command -v npx >/dev/null 2>&1; then
    echo "need npx to run Wrangler for --upload" >&2
    exit 1
fi

upload=${UPLOAD:-0}
selected=()
for arg in "$@"; do
    case "$arg" in
        --upload) upload=1 ;;
        *) selected+=("$arg") ;;
    esac
done

want() {
    [ ${#selected[@]} -eq 0 ] && return 0
    for name in "${selected[@]}"; do
        [ "$name" = "$1" ] && return 0
    done
    return 1
}

# name | command. A command is run from the engine checkout unless the name is marked,
# which is where the session itself lives in this repository.
manifest=$(cat <<'EOF'
device|verify/device/check.sh
region|verify/region/check.sh
smoke|__smoke__
c-abi|__c_abi__
faults|verify/faults/check.sh
c6|verify/gate.sh c6
c6-cut|verify/c6/cut.sh
nrf52840|verify/nrf52/check.sh
nrf52840-radio|python3 aether-mvp/host.py --link ieee802154
EOF
)

castdir=$(mktemp -d)
trap 'rm -rf "$castdir"' EXIT

while IFS='|' read -r name command <&3; do
    [ -z "$name" ] && continue
    want "$name" || continue

    case "$command" in
        __smoke__)
            cwd=$ktema
            command="target/debug/ktema-sim verify/scenarios/smoke.txt target/demo/smoke --reset"
            ( cd "$ktema" && rm -rf target/demo && mkdir -p target/demo && cargo build -q -p ktema-sim )
            ;;
        __c_abi__)
            cwd=$repo
            command="hub/tools/record/proof-capi-arch.sh"
            ;;
        *)
            cwd=$ktema
            ;;
    esac

    cast="$castdir/$name.cast"
    echo "recording $name"
    # v2 rather than the v3 default: a player or an upload target that only knows v2 shows the
    # first line and stops. Stdin is closed to the recorder: a child that reads it would take the
    # next manifest line.
    ( cd "$cwd" && asciinema rec -f asciicast-v2 --window-size 120x30 -c "$command" --idle-time-limit 1 --overwrite "$cast" </dev/null )

    # The cast is the source of the video, so it is archived beside the still rather than left in
    # the temporary directory.
    archived="$repo/hub/public/proofs/casts/$name.cast"
    mkdir -p "$(dirname "$archived")"
    cp "$cast" "$archived"

    # The still is a page asset and is committed. The video is footage and is published, so it is
    # rendered beside the cast and leaves with it. agg reads the cast's own idle limit, so a wait
    # before the first line arrives as that limit rather than as the wall clock.
    still="$repo/hub/public/proofs/$name.png"
    video="$castdir/$name.mp4"
    preview="$castdir/$name.gif"
    agg --select 100% --no-loop --font-size 18 "$cast" "$cast.still.gif" >/dev/null 2>&1
    agg --font-size 14 --fps-cap 8 "$cast" "$preview" >/dev/null 2>&1
    ffmpeg -loglevel error -y -i "$preview" -movflags +faststart -pix_fmt yuv420p \
        -vf "scale=trunc(iw/2)*2:trunc(ih/2)*2" -c:v libx264 -preset veryfast -crf 28 "$video"
    ffmpeg -loglevel error -y -i "$cast.still.gif" -frames:v 1 "$still"

    if [ "$upload" = 1 ]; then
        # The key carries the video's own instant, so a re-record is a new object and the
        # address a run document already states keeps answering its own bytes.
        stamp=$(stat -f '%Sm' -t '%Y%m%d-%H%M%S' "$video" 2>/dev/null || date -r "$video" +%Y%m%d-%H%M%S)
        key="demo/run-$name/$stamp.mp4"
        npx --yes wrangler@4 r2 object put "$bucket/$key" --file "$video" \
            --content-type video/mp4 --cache-control "public, max-age=31536000, immutable" --remote </dev/null
        echo "  $name  $host/$key"
        # The cast is archived on asciinema, which is where the other runs' `href` points.
        if cast_url=$(asciinema upload "$cast" </dev/null 2>/dev/null | awk '/https:\/\/asciinema.org/{print $1}') \
            && [ -n "$cast_url" ]; then
            echo "  cast   $cast_url"
        else
            echo "  cast   not uploaded; run: asciinema upload $archived" >&2
        fi
        echo "  replace its video and href in hub/src/posts/runs/$name.md"
    fi
done 3<<<"$manifest"
