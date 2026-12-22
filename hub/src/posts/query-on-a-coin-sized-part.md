---
title: "The same spatiotemporal query as SQLite, on a nail-sized part"
description: >-
  A split-screen recording with the console on the left and two insets on the right: a nail-sized
  part with no operating system or database answers a spatiotemporal box from its own flash over
  the ABI, while SQLite on a Raspberry Pi 5 answers the same box from the same live records in the
  lower inset, with a comparison strip along the bottom.
ktma:
  id: "mcu-nrf52840-spatiotemporal"
  line: "cost-stays-flat"
  order: -2
  kind: "video"
  products: ["Ktema"]
  platforms: ["bare-metal", "host"]
  shows: >-
    A field machine answers a query over a window of time and a range of place from its own flash,
    with no operating system, database, index, or filesystem to maintain, and returns the same
    records as a standard embedded database while its working memory stays fixed as the history
    fills and retires.
  evidence: >-
    One take: the part writes a history that wraps its ring, answers the box through the C ABI, and
    the host verifies the same bytes; SQLite 3.40.1 on a Raspberry Pi 5 answers the same box from the
    same live records.
  source: "https://pub-836aff2583c345ec8edfbd9fc6083ef0.r2.dev/demo/mcu-nrf52840-spatiotemporal/20261222-010703.mp4"
  poster: "/proofs/query-on-a-coin-sized-part.jpg"
  posterAlt: >-
    A split screen: the console on the left, the XIAO nRF52840 board in the upper-right inset, the
    Raspberry Pi 5 SQLite console in the lower-right inset with a small hardware thumbnail, and a
    comparison strip along the bottom.
  facts:
    - label: "Answer on the part"
      value: "a spatiotemporal box answered from its own flash over the C ABI, with no OS, database, filesystem, or index"
    - label: "Working memory"
      value: "4,512 bytes peak while the history fills and the ring retires records"
    - label: "Region"
      value: "495,616 bytes, fixed per part, holding a live window as old records retire in place"
    - label: "Agreement"
      value: "same count, fold, first, and last identifiers as SQLite on the same live records"
    - label: "Latency"
      value: "106.7 ms on the part against 245 us for SQLite on a Raspberry Pi 5"
    - label: "SQLite footprint"
      value: "257,264-byte engine high-water, 172,032-byte database, 65,536-byte index, 15,360 kB process RSS"
    - label: "One layout"
      value: "one key layout answers every one of the coordinate's 1,048,575 non-empty axis shapes"
    - label: "Fleet"
      value: "300,000 parts carry one firmware image and one layout, with 1,353,600,000 bytes of working memory and no database to maintain"
---

## When the record has to answer where it sits

A machine in the field records where it was and what it did. The operator who needs that history
later should get an answer without mounting a filesystem, opening a database, rebuilding an index,
or bringing the medium to a workstation. This take puts that arrangement on screen: a nail-sized
part holds its history in its own flash, retires its oldest records in place, and answers a
spatiotemporal range query over the C ABI. A host verifies the same bytes with no board in the
path, and SQLite on a Raspberry Pi 5 answers the same query from the same live records.

What scales is the floor. Working memory stays in kilobytes, the region stays fixed, and one
coordinate layout answers any combination of time and place without an index. The comparison is
the everyday embedded database path against a part that carries none of that stack.

## What your system gets

- **An answer from the machine where it stands:** the record answers from the medium that wrote
  it, with no enclosure to open and no service port to add.
- **A history that stays bounded:** the ring fills, retires its oldest records in place, and the
  working-memory peak stays flat while the live window keeps moving.
- **One layout for every window:** time and place are axes in the coordinate, so any combination
  works without building an index for that query shape.
- **The same result as the standard database path:** the count, the fold over the identifiers, and
  the first and last identifiers match SQLite on the same live records.
- **A fleet that carries no database:** one firmware image and one key layout serve every part, and
  the per-part figure stays fixed as the fleet grows.

## What happens in the demo

One take with the console on the left and two insets on the right. The upper inset shows the part
on its USB cable. The lower inset shows the Raspberry Pi 5 recording as it starts at the SQLite
step, with a small hardware thumbnail in its corner. A comparison strip under the caption band
tracks the part and the Raspberry Pi 5 as the run measures them.

1. **The part opens its region.** The firmware prints its identity, region geometry, and working
   memory high-water. Nothing in the path sits under a filesystem or database.
2. **A small history is written and queried.** The part writes records and answers a box over time
   and place directly from the mapped flash region.
3. **The ring fills and retires.** The take writes until the ring wraps and retires its oldest
   slots. The live count settles at 842, the ring reports 16 retired, and the working-memory peak
   stays at 4,512 bytes.
4. **The live window answers again.** The part answers the box over the live window and checks a
   retired point and the newest point. The retired point is absent and the newest point is present.
5. **The host verifies the bytes.** The host dumps the region and asks the same box with the
   reference reader, with no board in the path. Count, fold, first, and last identifiers agree on
   the same bytes.
6. **SQLite answers the same box.** The same live records are loaded into SQLite 3.40.1 on a
   Raspberry Pi 5. SQLite returns the same count, fold, first, and last identifiers, and the take
   prints its engine memory, database and index bytes, process RSS, and query latency beside the
   part's figures.

## The parts share almost nothing

| Hardware | Role | Architecture | Toolchain |
| --- | --- | --- | --- |
| XIAO nRF52840 | Holds the history and answers the box through the C ABI from its own flash | Arm Cortex-M4F, no OS | thumbv7em Rust shell and C application over `ktema.h` |
| Raspberry Pi 5 | Runs the SQLite 3.40.1 comparison over the same live records | Arm Cortex-A76, 4 cores, Linux | Python helper and SQLite |
| Host | Writes the first history, dumps the region, re-queries it with the reference reader, and prints the comparison | Host | `ktema-audit` |

The two sides share the record identifiers and the query box. The part carries no operating system,
database, filesystem, index, or host process; the Raspberry Pi 5 carries all of them.

## The fleet arithmetic, in numbers

The per-part figures come from the take. The fleet column multiplies them by 300,000 parts and the
shape count is the number of non-empty subsets of the coordinate's 20 axes.

| Measure | One part | 300,000 parts |
| --- | ---: | ---: |
| Working memory peak | 4,512 bytes | 1,353,600,000 bytes |
| Fixed region | 495,616 bytes | 148,684,800,000 bytes |
| SQLite engine high-water | 257,264 bytes | 77,179,200,000 bytes |
| Non-empty axis shapes one layout answers | 1,048,575 | 1,048,575 per part |
| Index bytes if a relational schema kept one 65,536-byte index per shape | 65,536 bytes per shape | 68,719,411,200 bytes |

A real relational schema builds the indexes its queries need, so the last row is the upper bound
over the coordinate surface rather than a claim that every database carries every index. The live
query costs about the same at two result sizes: 210 records answered in 106.7 ms and 88 records in
104.0 ms, which places the cost on the coordinate walk rather than on the number of hits.

## Scope and technical references

- Covered here: one part with its own flash region, a ring that retires old records, a
  spatiotemporal box answer through the C ABI, a host verification over the dumped bytes, and a
  SQLite comparison over the same live records on a Raspberry Pi 5.
- The part is slower than SQLite in raw query time: 106.7 ms against 245 us. The take states both
  figures and claims the fixed kilobyte working set, the absence of a database stack, the dimension
  surface, and the fleet maintenance saving.
- The part holds a fixed 495,616-byte region, so old records leave the live window. The take
  reports the live and retired counts rather than claiming an unbounded history on one part.
- No power meter is attached, so no energy figure is claimed. The path is USB serial: there is no
  radio, encryption, or multi-peer route in this take.
- The SQLite comparison holds the same live records and one box query. Its index covers the axes
  the box constrains, and the comparison is a single measured run rather than a benchmark suite.
- Related takes: [The record answers over the XIAO radio](/runs/nrf52840-radio/), [The record
  outlives the chip](/record-outlives-part/), and [The record crosses the link over the
  air](/record-over-radio/).

## Questions

**Does the part need an operating system or a database?**
No. The firmware opens its flash region directly, keeps the ring in that region, and answers the box
through the C ABI. There is no filesystem, index, database server, or host process under the record.

**How does the part fit history that keeps growing?**
It does not. The region is fixed at 495,616 bytes and the ring retires its oldest records in place,
so the live window moves while the working-memory peak stays at 4,512 bytes.

**Is the chip faster than SQLite?**
SQLite on the Raspberry Pi 5 answers in 245 us and the part takes 106.7 ms. The take shows the same
answer from a fixed kilobyte working set with no stack to maintain, and it prints both latencies so
the difference is visible.

**What does one coordinate layout save?**
The coordinate's 20 axes give 1,048,575 non-empty query shapes. One layout answers all of them
without an index per shape; a relational schema chooses an index for each shape it needs, and the
upper-bound figure for one 65,536-byte index per shape is 68,719,411,200 bytes.

**What does the 300,000-part figure mean?**
It is arithmetic over the measured per-part working memory, region, and SQLite engine memory. The
take records one physical part and one Raspberry Pi 5, and the fleet column projects those measured
figures.

**What does the host verify?**
The host reads the dumped region with no board in the path, re-answers the same box, and compares the
count, the fold over the identifiers, and the first and last identifiers with the part's report.

**Is the record path protected or wireless here?**
This take uses USB serial with no radio, encryption, or multi-peer route. The radio takes are listed
in the scope links.
