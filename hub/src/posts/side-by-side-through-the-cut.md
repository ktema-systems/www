---
title: "The record answers before the OS boots"
description: >-
  Power fails mid-write on an edge AI board. The real-time record answers from its own flash
  while the host's Linux, filesystem, and database are still coming back.
ktma:
  id: "mcu-ventunoq-cut"
  line: "medium-survives-the-cut"
  order: -3
  kind: "video"
  products: ["Ktema", "Dokime"]
  platforms: ["bare-metal", "host"]
  surfaces: ["abi"]
  basis: ["reference"]
  shows: >-
    Power fails mid-write on an edge AI board. When the rail returns, Linux is still booting; the
    controller beside it has already answered from its own flash, 4.784 s from reset. The host's
    file log and SQLite need 31.79 s of uptime to answer the same events. The recovery wait is
    gone from the real-time record.
  evidence: >-
    One take: one power cut during the write stream on one dual-brain board, with the bare-metal
    controller and the host's file log and SQLite answering on the next boot, and the controller's
    dumped region audited on the MPU and on the host.
  source: "https://pub-836aff2583c345ec8edfbd9fc6083ef0.r2.dev/demo/mcu-ventunoq-cut/20261227-144549-v3.mp4"
  poster: "/proofs/side-by-side-through-the-cut.jpg"
  posterAlt: >-
    The Arduino VENTUNO Q with the iCESugar-Pro on a dark bench after the cut, its LEDs lit and
    the blue 8x13 matrix showing the controller's 868 committed records.
  facts:
    - label: "Answer from flash"
      value: "4.784 s from reset: committed records read by address, with no filesystem, database open, or host"
    - label: "Answer from Linux and SQLite"
      value: "31.79 s of uptime: Linux boot, driver setup, SQLite open, integrity check, and row read complete before the report returns"
    - label: "What survives the cut"
      value: "the controller's committed records read by address on the next boot; the next event is absent at the next address"
    - label: "The agreement"
      value: "the controller's report agrees with the MPU audit of the dumped image on count, fold, newest, and the shared payload; the host's box query of the same image agrees"
    - label: "The cut"
      value: "one power cut during the write stream; an FPGA on its own clock latched the rail's fall and return, 10.3 s apart"
---

Power dies mid-write on an edge AI board. On the Linux side, the machine starts over: it boots
Linux, sets up drivers, mounts the filesystem, opens the database, and runs the integrity check.
On the other side, a bare-metal controller reads its own flash and answers.

The controller's committed records are readable by address 4.784 s from reset, with no filesystem
mount, database open, or host in the path. The host's file log and SQLite reach the same events at
31.79 s of uptime. Whether the host comes back clean, broken, or late does not enter the
controller's answer. The history is already there.

## What your system gets

- **An answer before the OS boots:** the controller serves its committed records from its own
  flash while the host's Linux stack is still starting, and the host's state does not change
  that.
- **A record with no recovery step:** it lives in a fixed region of the controller's flash, read
  by address, with no index to rebuild and no repair to run.
- **Your stack stays where it is:** the file log and SQLite remain on the host for the same
  events; adoption adds a flash partition and the C surface linked into the firmware.
- **A cut time measured off the board:** an iCESugar-Pro on the host's USB power, off the board's
  rail, latches the rail's fall and return in its own 25 MHz clock.

## What happens in the demo

One board with two brains: an MPU running Ubuntu, a file log, and SQLite on eMMC behind ext4, and
a bare-metal STM32H5 with its own internal flash.

1. **Arm both recorders.** The host's recorder writes into the file log and SQLite; the controller
   opens its flash region and stands by.
2. **Write one event stream on both.** Both record the same events, sharing index, identifier, and
   payload.
3. **Cut the power.** The rail drops mid-stream. An iCESugar-Pro witness on its own clock latches
   the fall and the return; the console prints the edge times and the footage's dark window is
   checked against them within one frame at render time.
4. **Answer after the rail returns.** The controller reports its live records, the fold, a box, the
   newest record read by address, and the absence of the next event, with elapsed cycles since
   reset. The host reports its uptime and its acknowledged set, with the SQLite readback matching
   the acknowledged fold.
5. **Compare one shared event.** The event both recorders hold reads the same payload in the file
   log and in SQLite.
6. **Audit the same bytes on two machines.** The MPU reads the controller's region over the debug
   port and writes the image to a file. The MPU audit of that image agrees with the controller's
   report on count, fold, newest, and the shared payload; the host opens the same image with the
   same tool and its box query agrees.

## The two read paths after the cut

Both paths hold the same events. The controller answers while the host is still booting.

<figure class="case-chart">
<svg viewBox="0 0 740 250" role="img" aria-label="Two rows from power return to an answer. The controller row passes through firmware boot and a record read and answers 4.784 s from reset. The host row passes through Linux boot, driver setup, SQLite open, and an integrity check and answers at 31.79 s of uptime.">
<title>What stands between power return and an answer</title>
<desc>Two rows of steps starting at power return. The controller row runs firmware boot and a record read, then answers 4.784 s from reset. The host row runs Linux boot, driver setup, SQLite open, and an integrity check, then answers at 31.79 s of uptime. The rows count steps, not elapsed time.</desc>
<line x1="40" y1="40" x2="40" y2="224" style="stroke: var(--line-2)" stroke-dasharray="3 4"/>
<text x="40" y="28" style="fill: var(--fg-3); font: 11px ui-monospace, monospace; letter-spacing: .08em">POWER RETURNS</text>
<line x1="40" y1="97" x2="56" y2="97" style="stroke: var(--line-2)"/>
<line x1="40" y1="201" x2="56" y2="201" style="stroke: var(--line-2)"/>
<text x="56" y="62" style="fill: var(--fg-3); font: 11px ui-monospace, monospace; letter-spacing: .08em">CONTROLLER RECORD LAYER</text>
<rect x="56" y="74" width="102" height="46" rx="2" style="fill: var(--bg); stroke: var(--line-2)"/>
<text x="107" y="101" text-anchor="middle" style="fill: var(--fg); font: 11.5px ui-sans-serif, sans-serif">firmware boot</text>
<path d="M158 97 H172 M167 93 L172 97 L167 101" style="fill: none; stroke: var(--line-2)"/>
<rect x="172" y="74" width="102" height="46" rx="2" style="fill: var(--bg); stroke: var(--line-2)"/>
<text x="223" y="101" text-anchor="middle" style="fill: var(--fg); font: 11.5px ui-sans-serif, sans-serif">record read</text>
<path d="M274 97 H288 M283 93 L288 97 L283 101" style="fill: none; stroke: var(--line-2)"/>
<rect x="288" y="74" width="176" height="46" rx="2" style="fill: color-mix(in srgb, var(--accent) 8%, transparent); stroke: color-mix(in srgb, var(--accent) 40%, transparent)"/>
<text x="376" y="93" text-anchor="middle" style="fill: var(--fg); font: 11.5px ui-sans-serif, sans-serif">answer</text>
<text x="376" y="109" text-anchor="middle" style="fill: var(--accent); font: 11px ui-monospace, monospace">4.784 s from reset</text>
<text x="56" y="166" style="fill: var(--fg-3); font: 11px ui-monospace, monospace; letter-spacing: .08em">EXISTING FILE LOG AND SQLITE (CONTROL)</text>
<rect x="56" y="178" width="102" height="46" rx="2" style="fill: var(--bg); stroke: var(--line-2)"/>
<text x="107" y="205" text-anchor="middle" style="fill: var(--fg); font: 11.5px ui-sans-serif, sans-serif">Linux boot</text>
<path d="M158 201 H172 M167 197 L172 201 L167 205" style="fill: none; stroke: var(--line-2)"/>
<rect x="172" y="178" width="102" height="46" rx="2" style="fill: var(--bg); stroke: var(--line-2)"/>
<text x="223" y="205" text-anchor="middle" style="fill: var(--fg); font: 11.5px ui-sans-serif, sans-serif">driver setup</text>
<path d="M274 201 H288 M283 197 L288 201 L283 205" style="fill: none; stroke: var(--line-2)"/>
<rect x="288" y="178" width="102" height="46" rx="2" style="fill: var(--bg); stroke: var(--line-2)"/>
<text x="339" y="205" text-anchor="middle" style="fill: var(--fg); font: 11.5px ui-sans-serif, sans-serif">SQLite open</text>
<path d="M390 201 H404 M399 197 L404 201 L399 205" style="fill: none; stroke: var(--line-2)"/>
<rect x="404" y="178" width="102" height="46" rx="2" style="fill: var(--bg); stroke: var(--line-2)"/>
<text x="455" y="205" text-anchor="middle" style="fill: var(--fg); font: 11.5px ui-sans-serif, sans-serif">integrity check</text>
<path d="M506 201 H520 M515 197 L520 201 L515 205" style="fill: none; stroke: var(--line-2)"/>
<rect x="520" y="178" width="176" height="46" rx="2" style="fill: color-mix(in srgb, var(--accent) 8%, transparent); stroke: color-mix(in srgb, var(--accent) 40%, transparent)"/>
<text x="608" y="197" text-anchor="middle" style="fill: var(--fg); font: 11.5px ui-sans-serif, sans-serif">answer</text>
<text x="608" y="213" text-anchor="middle" style="fill: var(--accent); font: 11px ui-monospace, monospace">31.79 s of uptime</text>
</svg>
<figcaption>Both rows start at power return and end at an answer. The controller needs a firmware boot and a record read; the host needs Linux, drivers, SQLite, and an integrity check. The controller's answer is in elapsed cycles from reset, the host's in uptime when the report returns.</figcaption>
</figure>

| | Controller record layer | Existing file log and SQLite (control) |
| --- | --- | --- |
| Role in the take | the separate evidence layer under test | the stack the board already runs, on the same event stream |
| Store | 2 MiB region of the controller's internal flash | a file log and SQLite on the host's eMMC behind ext4 |
| What has to run before a readable answer | boot and a record read | Linux boot, driver setup, SQLite open, integrity check |
| Answer boundary | 4.784 s from reset at 32 MHz | 31.79 s of uptime, after Linux boot, SQLite open, and integrity check |
| Readback after the cut | records read by address; the next event is absent at the next address | SQLite integrity ok; both stores hold every acknowledged event |

The controller committed 868 records; the newest, event 867, reads the payload `x=3 y=5 t=867` by
address, and the same payload reads in the host's log and SQLite. The next address is empty.

Reading and auditing are separate paths. The controller answered from its own flash while the host
was still booting. The audits open the region dumped after that answer: the MPU audit and the
host's box query are two readings of the same image with the same tool, and both agree with the
controller's report.

## Scope and related takes

One take, one power cut during the write stream, on one dual-brain board. A cut inside a single
record, one byte at a time, is a separate take: [The power cut at every byte](/runs/region/).

Related takes: [The record a power cut leaves](/runs/c6-cut/), [The record outlives the
chip](/record-outlives-part/), and [Spatiotemporal queries from a nail-sized
chip](/query-on-a-coin-sized-part/).

## Questions

**Do we replace the host's file log and SQLite?**
No. They stay on the host as the observation path for the same events. Adoption adds a flash
partition of its own and the C surface linked into the firmware; the host's drivers, scheduler,
file log, and database stay where they are.

**What if the host never comes back?**
The controller's committed records are on its own flash and read the same way. The host's file
log and SQLite would answer the same events; their recovery decides when they answer. It stays
outside the controller's path.

**Are the audits an independent check of the bytes?**
They are a second reading of the same dumped image with the same tool, one on the MPU and one on
the host, and both agree with the controller's report. The independent measurement in the take is
the cut's timing: an iCESugar-Pro on the host's USB power, off the board's rail, latches the
rail's fall and return in its own 25 MHz clock and reports the edges over the debugger's GPIO.
