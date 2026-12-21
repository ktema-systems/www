---
title: "One node, any scale"
description: >-
  A nail-sized XIAO nRF52840 with no operating system answers a multi-axis range query over its
  own flash through the C surface while a host checks the same bytes.
ktma:
  order: 5
  line: "cost-stays-flat"
  products: ["Ktema"]
  platforms: ["bare-metal"]
  shows: >-
    A microcontroller answers a range query over more than one axis of its stored history through
    the C surface, with no database, index server, or operating system under the records, and
    keeps its working memory bounded as the history fills and wraps.
---

## Purpose

To establish that answering a query over history does not need a host, a database, or an index
built beside the records. A bare-metal part keeps its history in its own flash, receives bounds
on more than one axis from a host, and returns the matching identifiers and count through the C
surface. A meter on the part's supply puts the power figure beside the memory figure, and the
part prints the working memory the answer used.

The node is the XIAO nRF52840, the smallest host in the claim. The customer path is the C
boundary: a C firmware includes `ktema.h` and links `libktema_capi.a`; it does not call the
engine's Rust API. The take is the one for `One node, any scale`.

## Procedure

1. Build a C firmware for the XIAO nRF52840 against `ktema.h` and `libktema_capi.a` for
   `thumbv7em-none-eabihf`, and stage it with the volume at the board's flash region.
2. Put a meter on the part's supply so its reading is visible in the take.
3. Send a box query with bounds on at least two axes from the host. The firmware answers with the
   identifiers and their count; the host reference answers the same query over the same bytes and
   the two sets agree.
4. Print the addresses returned, the reader's working memory, and the meter reading while the
   query runs. Repeat against a small history and against the history that fills the region, and
   put both results side by side.
5. Keep writing into the region until it wraps, report the retired records, and ask the query
   again over the live window. The working-memory peak stays bounded while the history fills and
   retires its oldest records.

## Preconditions

- A XIAO nRF52840 with a C board layer for its USB console, flash region storage, and DFU staging.
  The layer is the blocking item; the C ABI artifact and the record tools are already in the tree.
- A host query tool and volume builder for the small, full, and wrapped histories, and the
  reference comparison over the same bytes.
- A meter whose reading is legible in the same take.
- A query with bounds on at least two axes.

## Deliverable

A take of the query running on the part through the C surface, with the returned addresses, the
working-memory figures, the power reading, and the ring retirement on screen.

## Verification

The returned records are compared with a host reference over the same history. The power and
memory figures come from the meter and the part's own counters. The take states the total written
and the live count rather than claiming the part holds unbounded history.
