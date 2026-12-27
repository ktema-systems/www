---
title: "Side by side through the cut"
description: >-
  Power is cut mid-work to two recorders: one recovers a filesystem and database before answering,
  and the other answers by address as soon as power returns.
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
    After a sudden power cut, an operator can get the history back without waiting for a filesystem
    or database to repair: a bare-metal controller records into its own flash from an empty start
    and answers by address on the next boot, while a conventional stack beside it must recover or
    lose the write in flight.
  evidence: >-
    One take: one barrel power cut inside an in-flight write on one Arduino VENTUNO Q, with the
    bare-metal STM32H5 and an MPU running a file log and SQLite on the same event sequence, both
    sides answering on the next boot and the host and the MPU auditing the dumped region.
  source: "https://pub-836aff2583c345ec8edfbd9fc6083ef0.r2.dev/demo/mcu-ventunoq-cut/20261226-191736.mp4"
  poster: "/proofs/side-by-side-through-the-cut.jpg"
  posterAlt: >-
    The Arduino VENTUNO Q on a dark bench after the cut, its four LEDs green and the blue 8x13
    matrix lit with the two recorders' answers.
  facts:
    - label: "What survives"
      value: "every record committed before the cut, answered by address on the next boot"
    - label: "First answer, bare metal"
      value: "1.734 s from reset, with no repair step"
    - label: "First answer, file and SQLite"
      value: "37.83 s of uptime, after journal recovery and the integrity check"
    - label: "The write in flight"
      value: "kept in the log and recovered at boot; the database already held every acknowledged event"
    - label: "The agreement"
      value: "host and processor audits open the dumped region and report the same count, fold, and payload as the controller"
    - label: "The cut"
      value: "one barrel power cut inside an in-flight write; the processor was away 49.4 s"
---

A machine that keeps its history in a file log and a database meets a power cut by deciding what
to repair when it comes back. This take puts that stack beside a bare-metal controller on the same
board and cuts the power while both are writing. When power returns the controller answers its
committed records by address with no repair step, while the file and SQLite recorder recovers its
journal and the write in flight before it answers. The host and the board's own processor then
open the bytes the controller holds and read the same answer.

## What your system gets

- **History back without a recovery window.** The controller reads its committed records from its
  own flash on the next boot, at the address the question names.
- **The stack a team already ships stays where it is.** The conventional recorder keeps its file
  log and SQLite on the board's processor, on the same event sequence as the controller.
- **Two answers from two designs.** Both sides answer the same shared event after the cut, and the
  host and the processor verify the dumped region against the controller's own report.
- **A fixed partition.** The record lives in a region of the controller's internal flash of its
  own, and no committed record is retired.
- **No host in the loop.** The controller answers on its own; the host and the processor open the
  bytes after the fact.

## What happens in the demo

The take runs on one Arduino VENTUNO Q: a bare-metal STM32H5 with its own flash, and an MPU
running Ubuntu Linux with a file log and SQLite.

1. **Arm both recorders.** The processor's recorder writes into the file log and SQLite; the
   controller opens its flash region and stands by. The matrix on the board shows the
   acknowledged event count.
2. **Write one event sequence on both.** The two recorders write the same events, sharing index,
   identifier, and payload. They run at different rates, so the history they share is the prefix
   both hold, and the comparison is by index.
3. **Cut the power.** One barrel power cut lands inside an in-flight write. The console reports the
   processor leaving and returning 49.4 s later, and the controller's reset cause reports a
   brown-out and pin reset.
4. **Answer after power returns.** The controller reports its live records, the fold over every
   identifier, a box, the newest record read by address, and the absence of the next event, with
   the elapsed cycles since reset. The processor reports the journal recovery, the integrity
   check, its acknowledged set, the outcome of the write in flight, and its uptime.
5. **Compare one shared event.** The event both recorders hold reads the same payload in the file
   log and in SQLite.
6. **Open the dump on two machines.** The host reads the controller's region over the debug port;
   the processor's audit and the host's audit both report the same count, fold, and shared payload
   as the controller.

## The two sides after the cut

| | Bare-metal controller | Conventional recorder |
| --- | --- | --- |
| Where the record lives | 2 MiB region of the controller's internal flash | a file log and SQLite on the processor |
| State before the cut | 334 committed records, oldest index 0, none retired | 2,847 acknowledged events, contiguous |
| Write in flight | not committed, absent at the next address | event 2,847 in the log, absent from SQLite, recovered at boot |
| First answer | 1.734 s from reset at 32 MHz | 37.83 s of uptime from kernel start |
| Answer path | read by address, no repair step | journal recovery and integrity check first |
| Verified by | the controller's report, the processor audit, and the host audit on the dumped region | the same audits on the same shared event |

The controller answers from its own storage as soon as it boots. The conventional recorder has to
bring its journal back and confirm the database before it can answer, and in this take it kept
every event it had acknowledged and recovered the write in flight from its log.

## Scope and limits

- One take holds one barrel cut, a single point in time. The sweep that cuts every byte of a last
  record is [The power cut at every byte](/runs/region/), and the cold-boot case is [The record a
  power cut leaves](/runs/c6-cut/).
- The host agreement is over the bytes the controller holds, read out over the debug port, and
  not a separately written volume image.
- The two recorders run at different rates and share the prefix of the event sequence they both
  hold; the comparison is by index.
- The 49.4 s is the time until the processor returned to the console, Linux boot included. The
  footage shows the board dark for about 5.2 s.
- The controller's region is 2 MiB and holds about 2,010 records before the oldest is retired; this
  take leaves none retired.
- Related takes: [The record outlives the chip](/record-outlives-part/) and [Spatiotemporal queries
  from a nail-sized chip](/query-on-a-coin-sized-part/).

## Questions

**Does the operator need to mount a filesystem or open a database to read the controller's
records?**
No. The controller reads its committed records from its own flash by address at the next boot.
The host and the processor only open the dumped bytes to verify the answer.

**What did the conventional stack lose?**
In this take it lost none of the events it had acknowledged: the file log and SQLite held all 2,847
after recovery. The write in flight was in the log and not in the database, and the recorder
recovered it at boot.

**Why does the conventional side take longer to answer?**
Its uptime at the answer is 37.83 s: the processor boots Linux, recovers the SQLite journal,
checks integrity, and reads both stores. The controller answers 1.734 s after reset.

**Do the host and the board agree on the bytes?**
Yes. The host and the MPU open the same dumped region with the same audit tool, and both agree
with the controller on the box count, the full count and fold, the newest address, and the shared
event's payload.

**What does adopting the bare-metal side require?**
A flash partition of its own and the C surface linked into the firmware. The drivers, scheduler,
file log, and database on the other side stay where they are.
