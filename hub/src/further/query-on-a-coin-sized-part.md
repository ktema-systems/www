---
title: "The same spatiotemporal query as SQLite, on a fleet of nail-sized edges"
description: >-
  No OS, no database. A XIAO nRF52840 answers a spatiotemporal range query from its own flash
  over the C ABI with the same identifiers and digest as SQLite on a Raspberry Pi 5, at 4,976 bytes
  of working memory per device, and three hundred thousand edges carry one firmware image and
  one key layout with no database to maintain.
ktma:
  order: 5
  line: "cost-stays-flat"
  products: ["Ktema"]
  platforms: ["bare-metal"]
  shows: >-
    A nail-sized XIAO nRF52840 with no OS or database answers the same spatiotemporal range query
    as SQLite on a Raspberry Pi 5, returning the same identifiers and digest from its own flash over
    the C ABI while a host verifies the exact same bytes; the take prints both footprints, the
    fleet totals at three hundred thousand devices, and the million box shapes one key layout
    answers without an index.
---

## Purpose

To establish that a nail-sized part answers the same spatiotemporal range query as a standard
embedded database without a database stack, and that the property scales: time and place are
axes in the record's coordinate, the history stays in its own flash, and a host asks for the
records in a window of time and a range of place through the C surface. No OS, database server,
index, host process, or filesystem sits under the records. The comparison is SQLite on a Linux
host holding the same live records: the count, the fold, and the endpoint identifiers must
match, and the take prints both footprints.

The value is the fleet and the dimension surface rather than one query's speed. The working set
is bytes, the region is fixed and retires its oldest records, and the coordinate layout answers
any combination of axes in one key pass with no index. The take multiplies the measured
per-device figures by three hundred thousand devices and states the number of box shapes over
the coordinate's twenty axes against the indices a relational schema would choose for them.

The node is the XIAO nRF52840, the smallest host in the claim. The customer path is the C
boundary: a C firmware includes `ktema.h` and links `libktema_capi.a`; it does not call the
engine's Rust API.

## Procedure

1. Lay out the history with time and place as axes in the coordinate. Build a C firmware for the
   XIAO nRF52840 against `ktema.h` and `libktema_capi.a` for `thumbv7em-none-eabihf`, and stage it
   with the volume at the board's flash region.
2. Send a spatiotemporal box query with a lower and upper bound on the time axis and a range on at
   least one place axis. The firmware answers with the identifiers, their count, the working-memory
   figure, and the elapsed time.
3. Keep writing into the region until the ring has turned at least ten times, report the total
   written, the live count, and the retired records, and ask the query again over the live window.
   The working-memory peak stays bounded while the history fills and retires its oldest records.
4. Dump the region over the console and open the same bytes on the host with no board in the path.
   The host reference answers the box again and compares the sets; the retired window returns no
   record while the live window matches.
5. Load the identifiers the host reference read from the dump into SQLite on a Raspberry Pi 5, build an
   index for the axes the box constrains, and ask the same range. Compare the count, fold, first,
   and last identifiers with the device answer, and print the device and SQLite footprints and
   query times beside the answer. The Raspberry Pi 5 is recorded as its own console take, with its
   prompt, model, and SQLite version, separate from the console that carries the XIAO.
6. Multiply the measured per-device working memory, image size, and region by the fleet size, and
   print the fleet working memory beside SQLite's engine memory, the one image every device
   carries, the fixed region per device, and the number of box shapes over the coordinate's
   twenty axes against the index a relational schema needs for each shape.

## Preconditions

- A XIAO nRF52840 with a board support layer for its flash region storage. The existing XIAO
  tier already carries the USB console, clock, bootloader handback, LED abstraction, and DFU
  staging; NVMC write and erase and the C ABI application are the blocking items.
- A coordinate layout with time and at least one place axis.
- A host query tool and volume builder for the small, full, and wrapped histories, the region dump,
  and the reference comparison over the same bytes.
- A Raspberry Pi 5 with Python 3 and SQLite, reachable from the take's console by ssh and named by
  `SQLITE_HOST`. The comparison holds the same live records the dump holds and one box query.
- A measured NVMC write and erase rate, so the record count and the turn count in the take come
  from the part's own throughput.

## Deliverable

A take of the spatiotemporal query running on the part through the C surface, with the returned
identifiers, live count, working-memory figures, query latency, ring retirement, the host reference
verdict, the SQLite comparison, and the fleet totals and shape count on screen. The XIAO's
three-in-one LED and the Raspberry Pi 5's ACT and PWR LEDs show the same moment for each event,
with the verdict held at the end.

## Verification

The returned records are compared with a host reference over the same history and with SQLite on
the Raspberry Pi 5 over the same live records. The device's memory and latency figures come from
the part's own counters, and SQLite's from its own allocator status and a repeated timing. Each
query also prints its clock cycles, CPU time, the host's process RSS, the index byte growth for
the box shape, and the presence or absence of an OS, database, filesystem, and index. The fleet
totals are arithmetic over the measured per-device figures and the shape count is the number of
non-empty axis subsets of the twenty-axis coordinate. The take states the live record count,
working-memory peak, and box and point query latency beside the answer, states the total written
and the live count rather than claiming the part holds unbounded history, and prints the host
query time beside the device's rather than claiming the chip is faster. The host reference over
the dumped bytes is the verdict.
