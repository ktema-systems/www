---
title: "The record answers before the repair"
description: >-
  A power cut lands inside an in-flight write on one board: the bare-metal controller answers its
  committed records by address 4.784 s from reset, with no journal to roll back, while the file
  log and SQLite stack answers at 31.64 s of uptime.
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
    After a sudden power cut the history is readable on the next boot without a filesystem or
    database repair: a bare-metal controller serves committed records by address, while a file
    log and SQLite stack answers only after Linux boots, its journal rolls back, and its
    integrity check passes. Neither lost an acknowledged event; the difference is time to a
    readable answer and what has to run first.
  evidence: >-
    One take: one power cut inside an in-flight write on one Arduino VENTUNO Q, with the
    bare-metal STM32H5 and an MPU running a file log and SQLite on the same event sequence, both
    sides answering on the next boot and the host and the MPU auditing the dumped region.
  source: "https://pub-836aff2583c345ec8edfbd9fc6083ef0.r2.dev/demo/mcu-ventunoq-cut/20261227-144549-v2.mp4"
  poster: "/proofs/side-by-side-through-the-cut.jpg"
  posterAlt: >-
    The Arduino VENTUNO Q on a dark bench after the cut, its four LEDs green and the blue 8x13
    matrix lit with the two recorders' answers.
  facts:
    - label: "Answer after the cut, bare metal"
      value: "4.784 s from reset: committed records read by address, no repair step"
    - label: "Answer after the cut, file and SQLite"
      value: "31.64 s of uptime: after boot, journal rollback, and the integrity check"
    - label: "What the cut took"
      value: "no acknowledged event on either side; the write in flight (event 2,982) was in the log and recovered at boot"
    - label: "The agreement"
      value: "the controller's report and two audits of the dumped flash region agree on count, fold, and the shared event payload"
    - label: "The cut"
      value: "one power cut inside an in-flight write; the rail was down 10.3 s and the processor answered ssh 42 s after it returned"
    - label: "Board composition"
      value: "one VENTUNO Q: a QCS8275 host with an NPU and a bare-metal STM32H5, each with its own storage path"
---

Power fails mid-write and the history goes unreadable for as long as recovery takes. On one
Arduino VENTUNO Q this take cuts the rail inside an in-flight write to two recorders. The
bare-metal STM32H5 answers its committed records by address 4.784 s from reset, with no journal to
roll back and no database to open. The file log and SQLite stack answers at 31.64 s of uptime;
neither lost an acknowledged event, and the gap is what runs before the history is readable.

## What your system gets

- **History readable on the next boot.** The controller serves its committed records from its own
  flash by address. No filesystem mount, no journal rollback, and no database open stand between
  power return and the first answer.
- **A known, bounded answer path.** The controller's path is a boot and a record read. The
  conventional stack's path is a kernel boot, a journal rollback, an integrity check, and a row
  read, in that order.
- **The stack a team already ships stays.** The file log and SQLite remain on the board's
  processor, on the same event sequence as the controller; adoption adds a flash partition and
  the C surface, not a rewrite.
- **Independent evidence, not self-report.** An FPGA on its own clock latches the rail's fall and
  return; the controller's report, the processor's audit, and the host's audit are compared on
  the same bytes.
- **A fixed partition, no retirement.** The record lives in a 2 MiB region of the controller's
  internal flash; no committed record was retired in this take.

## What happens in the demo

The take runs on one Arduino VENTUNO Q: a QCS8275 host with an NPU running Ubuntu Linux, a file
log and SQLite on the eMMC behind ext4, and a bare-metal STM32H5 with its own flash on the same
board.

1. **Arm both recorders.** The processor's recorder writes into the file log and SQLite; the
   controller opens its flash region and stands by.
2. **Write one event sequence on both.** Both recorders write the same events, sharing index,
   identifier, and payload. They run at different rates, so the shared history is the prefix both
   hold and the comparison is by index.
3. **Cut the power.** One power cut lands inside an in-flight write. The iCESugar-Pro witness
   latches the rail's fall and return on its own 25 MHz clock and USB power; the console prints
   the edge times and the footage's dark window is checked against them within one frame.
4. **Answer after power returns.** The controller reports its live records, the fold, a box, the
   newest record read by address, and the absence of the next event, with elapsed cycles since
   reset. The processor reports its uptime, the rollback and integrity timings, its acknowledged
   set with the SQLite readback matching the acknowledged fold and passing the integrity check,
   and the outcome of the write in flight.
5. **Compare one shared event.** The event both recorders hold reads the same payload in the file
   log and in SQLite.
6. **Open the dump on two machines.** The host reads the controller's region over the debug port;
   the processor's audit and the host's audit report the same count, fold, and shared payload as
   the controller.

## The two sides after the cut

| | Bare-metal controller | Conventional recorder |
| --- | --- | --- |
| Storage | 2 MiB region of the controller's internal flash | a file log and SQLite on the processor's eMMC behind ext4 |
| Committed before the cut | 868 records, indices 0 to 867, next event 868 absent | 2,982 acknowledged events, contiguous, indices 0 to 2,981 |
| Write in flight | absent at the next address | event 2,982 in the log, absent from SQLite, recovered at boot |
| What had to run first | boot and record read | Linux boot, journal rollback, integrity check |
| First answer | 4.784 s from reset at 32 MHz | 31.64 s of uptime from kernel start |
| Verified by | its own report, the processor audit, and the host audit of the dump | the same audits on the same shared event |

The controller answers from its own storage as soon as it boots. The conventional recorder
answers after the rollback and integrity check pass; in this take it kept every event it had
acknowledged and recovered the write in flight from its log.

The two answer times have different origins, so the page compares the answer boundary and not the
numbers: 4.784 s is the controller's elapsed cycles from reset at 32 MHz, and 31.64 s is the
processor's uptime from kernel start, of which rollback and the integrity read take 0.001 s and
0.023 s and boot and driver setup the rest.

Serving and auditing are separate paths. The controller serves a record from its own flash with
the host idle. After the fact, the host reads the region out over the debug port and the host and
the processor audit those bytes against the controller's own report.

## Limits and next gates

The take states one point: one cut, inside one write, on one board. These are the limits and the
gates that close them.

- **One cut.** The sweep over every byte of a last record is a separate take:
  [The power cut at every byte](/runs/region/) and [The record a power cut leaves](/runs/c6-cut/).
- **Natural rates.** The recorders ran at their own rates here (about 1 to 3.4 over the window). A
  comparison at equal, saturated rates is the next gate.
- **Logic-level witness.** The witness samples the rail's logic level at 320 ns; it does not
  capture the analog waveform. The processor's ssh line is its own boundary and is not the rail.
- **Bytes held by the controller.** The audits read the bytes the controller holds, not a separate
  volume image.
- **Region size.** 2 MiB holds about 2,010 records before the oldest is retired; none were retired
  here.
- Related takes: [The record outlives the chip](/record-outlives-part/) and [Spatiotemporal queries
  from a nail-sized chip](/query-on-a-coin-sized-part/).

## Questions

**Does the operator need to mount a filesystem or open a database to read the controller's
records?**
No. The controller reads its committed records from its own flash by address at the next boot.
Mounting, rollback, and the database open belong to the conventional stack's path.

**What did the conventional stack lose?**
Nothing it had acknowledged: the file log and SQLite held all 2,982 after recovery. The write in
flight was in the log and not in the database, and the recorder recovered it at boot. The
difference in this take is the answer path and its time, not data loss.

**Why does the conventional side take longer to answer?**
Its uptime at the answer is 31.64 s: the processor boots Linux, rolls back the SQLite journal,
runs the integrity check, and reads both stores. The controller answers 4.784 s after reset.

**Do the host and the board agree on the bytes?**
Yes. The host and the MPU open the same dumped region with the same audit tool, and both agree
with the controller on the box count, the full count and fold, the newest address, and the shared
event's payload.

**How is the cut time matched to the hardware?**
An FPGA on the host's USB power runs independently of the board rail, latches the rail's fall and
return in its own 25 MHz clock, and reports the edge times over the debugger's GPIO. The console
prints them as its power lines, the ledger names the capture, and the footage's dark window is
checked against those lines within one frame at render time.

**What does adopting the bare-metal side require?**
A flash partition of its own and the C surface linked into the firmware. The drivers, scheduler,
file log, and database on the other side stay where they are.
