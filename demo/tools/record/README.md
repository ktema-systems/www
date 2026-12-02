# Recorded media

How a recording made in this tree reaches a page. A still is committed, a video is published, and
a document states the address. The rule is the same for a terminal run and for camera footage; the
encoder settings differ and are stated separately.

## Where a file lives

| File | Lives | Named by |
|---|---|---|
| Still | `demo/public/`, committed | the document's `poster`, a root-absolute path |
| Video | the `ktema-demo-media` bucket | the document's `video` or `source`, an absolute URL |

A video is never committed. A clone stays small, and a reader who is given an address fetches the
bytes without the repository holding them.

## The key

| Page | Key |
|---|---|
| An item under `runs/` | `demo/run-<item>/<YYYYMMDD-HHMMSS>.mp4` |
| A page whose kind is `video` | `demo/<demonstration id>/<YYYYMMDD-HHMMSS>.mp4` |

The instant is the video's own, so a re-record is a new object. An address a document already states
keeps answering its own bytes, and a reader who cached it is never served a different take. A
revision of a take made under the same instant carries a suffix, as `20261115-083500-v3` does.

## Upload

```sh
key=demo/run-<item>/<YYYYMMDD-HHMMSS>.mp4
npx --yes wrangler@4 r2 object put "ktema-demo-media/$key" --file <video> \
    --content-type video/mp4 \
    --cache-control "public, max-age=31536000, immutable" \
    --remote
```

`--remote` writes to the bucket; without it Wrangler writes to a local simulation. The key is
immutable, so the cache control can be a year and the host serves the object from its edge.

`R2_BUCKET` and `R2_HOST` name another bucket and the host it is served from. The default host is
`https://pub-836aff2583c345ec8edfbd9fc6083ef0.r2.dev`.

## What the document states

| Field | Where it lands |
|---|---|
| `video` on a run | the inline player under the title |
| `href` on a run | the Recording link in the run metadata; an `asciinema.org` address is labelled for that site |
| `source` on a `video` page | the inline player |
| `poster` | the frame shown before play |
| `posterAlt` | the figure caption |

A run states `video` and `href` together when a cast exists, so the player and the replay link name
the same take.

## Encoding

A terminal recording is the cast, rendered twice: once to the still and once to the video.

| Step | Setting |
|---|---|
| `asciinema rec` | `--window-size 120x30 --idle-time-limit 1` |
| Still | `agg --select 100% --no-loop --font-size 18`, then one frame |
| Video | `agg --font-size 14 --fps-cap 8`, then H.264 |
| `ffmpeg` | `-movflags +faststart -pix_fmt yuv420p -vf "scale=trunc(iw/2)*2:trunc(ih/2)*2" -c:v libx264 -crf 18` |

The geometry is fixed because the still's shape is the card's shape. The still is the cast's last
frame, so a session that should end on a summary prints it last. The frame rate is capped at 8,
which is what holds a terminal take at tens of kilobytes.

`-movflags +faststart` puts the index before the media. Every player on this tree sets
`preload="metadata"`, so a take without it delays the first frame and the poster.

Camera footage follows the same key, field and cache rules. It is H.264 with `yuv420p`, so both
dimensions stay even, and it runs to tens of megabytes where a terminal take runs to tens of
kilobytes. The index sits at the front here too, for the same reason.

## Check the upload

```sh
curl -sSI <address> | sed -n '1p;/[Cc]ontent-[Tt]ype/p;/[Cc]ache-[Cc]ontrol/p'
```

A good object answers `200 OK`, `video/mp4`, and the immutable cache control. An object that
answers without `Cache-Control` came from an upload that omitted the flag; it is re-uploaded to the
same key with the flag.

## Reproducing the proofs

The terminal proofs are recordings of real runs of the engine.

| Name | What it shows | Where the session runs |
|---|---|---|
| `device` | A RISC-V device tier and the host write the same volume, byte for byte | `verify/device/check.sh` in the engine checkout |
| `region` | The log is cut at each byte and every run recovers; the header refuses a change | `verify/region/check.sh` |
| `smoke` | A thirteen-step record round trip, hashed to one digest | `ktema-sim` over `verify/scenarios/smoke.txt` |
| `c-abi` | The same C test body on a Cortex-M4 and a RISC-V core, with the same measurements | `proof-capi-arch.sh` in this directory |
| `faults` | A refused write, a worn medium, and a buffered write past the end of a run | `verify/faults/check.sh` |

```sh
demo/tools/record/record.sh                 # every proof
demo/tools/record/record.sh faults          # one proof
demo/tools/record/record.sh smoke c-abi     # a few
```

Each run records a cast at `120x30`, renders the still to `demo/public/proofs/<name>.png`, and
keeps the recording in a temporary directory through a GIF intermediate. The cast and the video
leave with it, so a run is published by `--upload` or not at all.

```sh
demo/tools/record/record.sh --upload device
```

This records, renders the still, puts the video in the bucket, and prints its address. Replace that
proof's `video` in `corpus/docs/runs/<name>.md` with it, then commit the still and the document
together.

The engine checkout is `../ktema` by default. `KTEMA_DIR` points at another one. `ffmpeg` renders
both the still and the video, so it is a requirement. Wrangler has to be logged in, which
`npx wrangler@4 login` does once.

A run recorded off this host is outside this manifest and states its own `command`, as
`runs/aarch64.md` and `runs/robot.md` do. The session scripts for those two live in the `kletos`
checkout, since that is the tree they drive.
