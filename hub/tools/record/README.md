# Recorded media

How a recording made in this tree reaches a page. A still is committed, a video is published, and
a document states the address. The rule is the same for a terminal run and for camera footage; the
encoder settings differ and are stated separately.

## Where a file lives

| File | Lives | Named by |
|---|---|---|
| Still | `hub/public/`, committed | the document's `poster`, a root-absolute path |
| Cast | `hub/public/proofs/casts/<name>.cast` and `asciinema.org`, committed | the document's `href`, the address the upload prints |
| Video | the `ktema-demo-media` bucket | the document's `video` or `source`, an absolute URL |

A video is never committed. A clone stays small, and a reader who is given an address fetches the
bytes without the repository holding them. The cast is small enough to keep, and it is the source
the video was rendered from, so it is committed beside the still and uploaded where a reader can
replay it.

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
| `asciinema rec` | `-f asciicast-v2 --window-size 120x30 --idle-time-limit 1` |
| Still | `agg --select 100% --no-loop --font-size 18`, then one frame |
| Video | `agg --font-size 14 --fps-cap 8`, then H.264 |
| `ffmpeg` | `-movflags +faststart -pix_fmt yuv420p -vf "scale=trunc(iw/2)*2:trunc(ih/2)*2" -c:v libx264 -preset veryfast -crf 28` |

`-crf 28` is the one quality setting. A clean 1080p capture reads as produced; the slight
compression of a real screen recording reads as captured, and it keeps a take to hundreds of
kilobytes. Do not tune it per run.

120x30 renders 1024x608, the frame the takes on this tree have used. `agg` reads the cast's own
`idle_time_limit`, so a wait before the first line arrives as that limit rather than as the wall
clock; a renderer that overrides it with a large value puts the wait back on screen.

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
| `nrf52840-radio` | The XIAO nRF52840 answers over IEEE 802.15.4 through the ESP32-C6 bridge; the console prints the records, digest, exchange count, and RSSI span | `python3 aether-mvp/host.py --link ieee802154` |

```sh
hub/tools/record/record.sh                 # every proof
hub/tools/record/record.sh faults          # one proof
hub/tools/record/record.sh smoke c-abi     # a few
```

Each run records at `120x30`, renders the still to `hub/public/proofs/<name>.png`, and copies the
cast to `hub/public/proofs/casts/<name>.cast`. The video leaves in a temporary directory, so it is
published by `--upload` or not at all.

```sh
hub/tools/record/record.sh --upload device
```

This records, writes the still and the cast, puts the video in the bucket, uploads the cast, and
prints both addresses. Replace that proof's `video` and `href` in `hub/src/posts/runs/<name>.md`
with them, then commit the still, the cast, and the document together.

The engine checkout is `../ktema` by default. `KTEMA_DIR` points at another one. `ffmpeg` renders
both the still and the video, so it is a requirement. Wrangler has to be logged in, which
`npx wrangler@4 login` does once.

A run recorded off this host is outside this manifest and states its own `command`, as
`runs/aarch64.md` and `runs/robot.md` do. The session scripts for those two live in the `kletos`
checkout, since that is the tree they drive.

## A headless run

A run with no front end is recorded here like any other. The manifest is where it is registered,
so the cast, the still and the video come from one command rather than from a session someone
assembles by hand. This is the standard for this tree: a new headless run is a manifest line, not
a new script.

| What | Where it is stated |
|---|---|
| the command a reader repeats | `command` in `hub/src/posts/runs/<name>.md` |
| the cast | `href` there, the `asciinema.org` address `record.sh --upload` prints |
| the video | `video` there, the bucket address `record.sh --upload` prints |
| the still | `poster` and `posterAlt` there, the file this script writes |

Add the run to the manifest as `<name>|<command>`, where the command runs from the engine checkout
unless it is marked otherwise, and record it:

```sh
hub/tools/record/record.sh --upload <name>
```

That records at `120x30`, copies the cast to `hub/public/proofs/casts/<name>.cast`, uploads the
video to `demo/run-<name>/<stamp>.mp4`, uploads the cast to `asciinema.org`, and prints the two
addresses. Put the video address in `video` and the cast address in `href`; commit the still and
the cast with the document.

### Hardware the console has to name

A run that claims a physical part states it on the console, from the part itself, and the gate
checks the statement. A MAC or an identifier that only the firmware prints is an assertion; one
the flasher or the ROM also read is evidence, because the two readers share nothing but the die.
`verify/c6` is the worked example: the boot prints `part esp32c6 mac <mac>` from the eFuse, and
`check.sh` fails unless the flasher read the same MAC before the firmware ran. A run on an
emulator, or one read from a log, does not carry that line and does not claim the cell.

The traps are the reason this section exists.

- A cast against a pty that is not a terminal records `cols` of a handful and `rows` of one, and
  the frame then has a shape no card can hold. The window is stated on the recording, never
  inherited: `120x30` is the frame.
- `agg` writes a GIF whatever the output extension says. A file named `.png` that starts `GIF89a`
  is not a still; convert a frame and check the dimensions before committing.
- A still that is not the frame's shape is cropped by `object-fit: cover`, which is how a terminal
  thumbnail ends up missing its first and last lines.
- A run whose take is a cast and not a video still carries a `poster`, so the page draws the still
  beside the player rather than a bare title.
- `asciinema upload` needs the install to be linked once. A recording that uploads nothing still
  leaves the cast committed; `href` waits for the address rather than pointing at the repository.
