# Recorded proofs

The terminal proofs on `/runs` are recordings of real runs of the engine. A cast is
not kept in this repository: the still is committed, and the video is published in the
`ktema-demo-media` bucket, so a page carries an address rather than a file. This directory is
what makes each one reproducible.

## What the proofs are

| Name | What it shows | Where the session runs |
|---|---|---|
| `device` | A RISC-V device tier and the host write the same volume, byte for byte | `verify/device/check.sh` in the engine checkout |
| `region` | The log is cut at each byte and every run recovers; the header refuses a change | `verify/region/check.sh` |
| `smoke` | A thirteen-step record round trip, hashed to one digest | `ktema-sim` over `verify/scenarios/smoke.txt` |
| `c-abi` | The same C test body on a Cortex-M4 and a RISC-V core, with the same measurements | `proof-capi-arch.sh` in this directory |
| `faults` | A refused write, a worn medium, and a buffered write past the end of a run | `verify/faults/check.sh` |

## Re-record one or all

```sh
demo/tools/record/record.sh                 # every proof
demo/tools/record/record.sh faults          # one proof
demo/tools/record/record.sh smoke c-abi     # a few
```

Each run records a cast at `120x30`, renders the last frame to
`demo/public/proofs/<name>.png`, and the recording to a temporary directory (through a GIF
intermediate). The cast and the video are left there, so a run is published by `--upload` or
not at all. The terminal geometry is fixed because the still's shape is the card's shape, and
the video is the run page's medium, with the browser's own play, pause and scrub controls.

The engine checkout is `../ktema` by default. `KTEMA_DIR` points at another one.

The still is the cast's last frame at `--font-size 18`. The video is the cast rendered to
GIF at `--font-size 14`, then encoded to H.264; `ffmpeg` does both conversions, so it is a
requirement. A run whose session should end on a summary has to print it last, because
that is the frame the card shows.

## Publish a new recording

```sh
demo/tools/record/record.sh --upload device
```

This records, renders the still, puts the video in the bucket, and prints its address.
Replace that proof's `video` in `corpus/docs/runs/<name>.md` with it, then commit the still
and the document together. The key carries the video's own instant, so a re-record is a new
object and an address a document already states keeps answering its own bytes.

`R2_BUCKET` and `R2_HOST` name another bucket and the host it is served from. Wrangler has
to be logged in, which `npx wrangler@4 login` does once.
