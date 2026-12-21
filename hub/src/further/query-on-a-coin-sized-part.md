---
title: "Database-grade spatiotemporal queries on a nail-sized chip"
description: >-
  No OS, no database. A XIAO nRF52840 serves spatiotemporal range queries straight from on-board
  flash over the ABI while a host verifies the exact same bytes.
ktma:
  order: 5
  line: "cost-stays-flat"
  products: ["Ktema"]
  platforms: ["bare-metal"]
  shows: >-
    With no OS or database stack, a nail-sized XIAO nRF52840 answers database-grade spatiotemporal
    range queries straight from its own flash over the C ABI while a host verifies the exact same
    bytes; the take prints the live record count, working-memory peak, and query latency beside
    the answer.
---

## Purpose

To establish that a nail-sized part answers database-grade spatiotemporal range queries with no
database stack: time and place are axes in the record's coordinate, the history stays in its own
flash, and a host asks for the records in a window of time and a range of place through the C
surface. No OS, database server, index, host process, or filesystem sits under the records. A
meter on the part's supply puts the power figure beside the memory figure, and the part prints
the working memory and query latency beside the answer.

The take carries the cost line that makes `database-grade` checkable: the live record count, the
working-memory peak the part reports, and the box and point query latencies it measures. The host
reference over the same dumped bytes is the verdict.

The node is the XIAO nRF52840, the smallest host in the claim. The customer path is the C
boundary: a C firmware includes `ktema.h` and links `libktema_capi.a`; it does not call the
engine's Rust API.

## Procedure

1. Lay out the history with time and place as axes in the coordinate. Build a C firmware for the
   XIAO nRF52840 against `ktema.h` and `libktema_capi.a` for `thumbv7em-none-eabihf`, and stage it
   with the volume at the board's flash region.
2. Put a meter on the part's supply so its reading is visible in the take.
3. Send a spatiotemporal box query with a lower and upper bound on the time axis and a range on at
   least one place axis. The firmware answers with the identifiers, their count, the working-memory
   figure, and the elapsed time; the host reference answers the same query over the same bytes and
   the two sets agree.
4. Print the addresses returned, the reader's working memory, the query latency, and the meter
   reading while the query runs. Repeat against a small history and against the history that fills
   the region, and put both results side by side.
5. Keep writing into the region until the ring has turned at least ten times, report the total
   written, the live count, and the retired records, and ask the query again over the live window.
   The working-memory peak stays bounded while the history fills and retires its oldest records.
6. Dump the region over the console and open the same bytes on the host with no board in the path.
   The host reference answers each box again and compares the sets; the retired window returns no
   record while the live window matches.

## Preconditions

- A XIAO nRF52840 with a board support layer for its flash region storage. The existing XIAO
  tier already carries the USB console, clock, bootloader handback, LED abstraction, and DFU
  staging; NVMC write and erase and the C ABI application are the blocking items.
- A coordinate layout with time and at least one place axis.
- A host query tool and volume builder for the small, full, and wrapped histories, the region dump,
  and the reference comparison over the same bytes.
- A measured NVMC write and erase rate, so the record count and the turn count in the take come
  from the part's own throughput.
- A meter whose reading is legible in the same take.

## Deliverable

A take of the spatiotemporal query running on the part through the C surface, with the returned
addresses, live count, working-memory figures, query latency, power reading, and ring retirement
on screen.

## Verification

The returned records are compared with a host reference over the same history. The power and
memory figures come from the meter and the part's own counters. The take states the live record
count, working-memory peak, and box and point query latency beside the answer, and states the
total written and the live count rather than claiming the part holds unbounded history. The host
reference over the dumped bytes is the verdict.
