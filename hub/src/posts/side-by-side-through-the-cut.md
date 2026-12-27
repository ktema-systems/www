---
title: "The record answers without the recovery path"
description: >-
  A power cut lands inside an in-flight write on one board: the controller's committed records
  are readable by address 4.784 s after reset, with no filesystem, database open, or host in the
  path. The file log and SQLite stack the board already runs is the control, and its answer
  waits for Linux boot, journal rollback, and the integrity check.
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
    After a sudden power cut the controller's committed records are readable by address on the
    next boot, with no filesystem mount, journal rollback, database open, or host as a
    precondition. The file log and SQLite the board already runs is the control on the same
    event sequence: it keeps every acknowledged event and answers when its Linux boot, journal
    rollback, and integrity check complete. The controller's region is a separate evidence layer
    beside that stack, and neither recorder lost an acknowledged event.
  evidence: >-
    One take: one power cut inside an in-flight write on one Arduino VENTUNO Q, with the
    bare-metal STM32H5 and an MPU running a file log and SQLite on the same event sequence, both
    answering on the next boot and the host and the MPU auditing the dumped region.
  source: "https://pub-836aff2583c345ec8edfbd9fc6083ef0.r2.dev/demo/mcu-ventunoq-cut/20261227-144549-v2.mp4"
  poster: "/proofs/side-by-side-through-the-cut.jpg"
  posterAlt: >-
    The Arduino VENTUNO Q on a dark bench after the cut, its four LEDs green and the blue 8x13
    matrix lit with the two recorders' answers.
  facts:
    - label: "Controller answer after the cut"
      value: "4.784 s from reset: committed records read by address, with no filesystem, database open, or host"
    - label: "Control stack answer after the cut"
      value: "31.64 s of uptime: after Linux boot, journal rollback (0.001 s), and the integrity check (0.023 s)"
    - label: "What the cut took"
      value: "no acknowledged event on either recorder; the controller's write in flight (event 868) is absent at the next address, and the processor's write in flight (event 2,982) was in its log and recovered at boot"
    - label: "The agreement"
      value: "the controller's report and two audits of the dumped flash region agree on count, fold, and the shared event payload"
    - label: "The cut"
      value: "one power cut inside an in-flight write; the rail was down 10.3 s and the processor answered ssh 42 s after it returned"
    - label: "Board composition"
      value: "one VENTUNO Q: a QCS8275 host with an NPU and a bare-metal STM32H5, each with its own storage path"
---

Power fails mid-write. On one Arduino VENTUNO Q this take cuts the rail inside an in-flight
write to two recorders: a bare-metal STM32H5 record layer and the file log and SQLite stack the
board's MPU already runs. The take asks one question: what has to run before the controller's
committed records are readable?

The STM32H5 reads them from its own flash by address 4.784 s from reset, with no filesystem
mount, no journal rollback, no database open, and no host in the path. The file log and SQLite
answer at 31.64 s of uptime, after Linux boots, the journal rolls back, and the integrity check
passes. Neither recorder lost an acknowledged event; the controller's region is a separate
evidence layer, read without the recovery path the existing stack needs.

## What your system gets

- **A read path with no recovery precondition.** The controller serves its committed records from
  its own flash by address on the next boot. No filesystem mount, journal rollback, database
  open, or host stands between power return and the answer.
- **The stack a team already ships stays.** The file log and SQLite remain on the board's
  processor as the observation path for the same event sequence. Adoption adds a flash partition
  and the C surface, not a rewrite.
- **The existing stack's precondition is measured.** Its answer comes after a kernel boot, a
  journal rollback, an integrity check, and a row read, in that order; the take records each
  part so the comparison is between read paths and their preconditions.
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
2. **Write one event sequence on both.** Both write the same events, sharing index, identifier,
   and payload. They run at their own rates, so the shared history is the prefix both hold and
   the comparison is by index.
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

## The two read paths after the cut

The table states the precondition each read path needs and the role each side plays. The counts
are stated below as each recorder's own state; the recorders ran at their own rates, so the
counts are not a scoreboard.

| | Controller record layer | Existing file log and SQLite (control) |
| --- | --- | --- |
| Role in the take | the separate evidence layer under test | the stack the board already runs, on the same event sequence |
| Store | 2 MiB region of the controller's internal flash | a file log and SQLite on the processor's eMMC behind ext4 |
| What has to run before a readable answer | boot and a record read | Linux boot, journal rollback, integrity check, database open |
| Answer boundary | 4.784 s from reset at 32 MHz | 31.64 s of uptime from kernel start, after rollback (0.001 s) and the integrity read (0.023 s) |
| What the cut left | no acknowledged event lost; the write in flight is absent at the next address | no acknowledged event lost; the write in flight was in the log and recovered at boot |
| Audited agreement | the shared event, the full count, and the fold agree with the host and MPU audits | the shared event and the acknowledged fold agree across the log and SQLite |

The controller held 868 committed records, indices 0 to 867, and event 868, the write in flight,
was absent at the next address. The conventional recorder acknowledged 2,982 events, indices 0 to
2,981, and event 2,982, the write in flight, was in its log, absent from SQLite, and recovered at
boot. Event 867, inside the prefix both hold, reads the same payload `x=3 y=5 t=867` in the
controller's region, in the log, and in SQLite.

The two answer numbers have different origins and measure different preconditions. 4.784 s is
the controller's elapsed cycles from reset at 32 MHz. 31.64 s is the processor's uptime from
kernel start, of which rollback and the integrity read take 0.001 s and 0.023 s and boot and
driver setup the rest. The take compares the two answer boundaries and what has to run before
each; it does not benchmark a database against a flash region.

Serving and auditing are separate paths. The controller serves a record from its own flash with
the host idle. After the fact, the host reads the region out over the debug port and the host and
the processor audit those bytes against the controller's own report.

## Limits and next gates

The take states one point: one cut, inside one write, on one board. These are the limits and the
gates that close them.

- **Not a database comparison.** The file log and SQLite are the control the board already
  ships, observed when its recovery path completes. The take states the precondition of each
  read path and makes no claim about one database against a flash region.
- **One cut.** The sweep over every byte of a last record is a separate take:
  [The power cut at every byte](/runs/region/) and [The record a power cut leaves](/runs/c6-cut/).
- **Own rates.** The recorders ran at their own rates here (about 1 to 3.4 over the window), so
  the shared history is the prefix both hold and the comparison is by index. Saturation behavior
  belongs to a separate gate.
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
Mounting, rollback, the database open, and the host belong to the existing stack's path and its
audit, not to the controller's read path.

**Did the existing stack lose anything?**
Nothing it had acknowledged: the file log and SQLite held all 2,982 after recovery, and the write
in flight was in the log, absent from SQLite, and recovered at boot. The take uses that stack as
the control for the same events; the difference it states is the precondition each read path
needs, not data loss.

**What stands before the existing stack's answer?**
Its uptime at the report is 31.64 s: Linux boots, the SQLite journal rolls back, the integrity
check runs, and the stores are read. Rollback is 0.001 s and the integrity read 0.023 s; boot and
driver setup take the rest. The number is the precondition of that path, not a database
benchmark.

**Do the host and the board agree on the bytes?**
Yes. The host and the MPU open the same dumped region with the same audit tool, and both agree
with the controller on the box count, the full count and fold, the newest address, and the shared
event's payload.

**How is the cut time matched to the hardware?**
An FPGA on the host's USB power runs independently of the board rail, latches the rail's fall and
return in its own 25 MHz clock, and reports the edge times over the debugger's GPIO. The console
prints them as its power lines, the ledger names the capture, and the footage's dark window is
checked against those lines within one frame at render time.

**What does adopting the controller's record layer require?**
A flash partition of its own and the C surface linked into the firmware. The drivers, scheduler,
file log, and database on the other side stay where they are; the controller's region is a
separate evidence layer beside them.
