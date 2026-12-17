---
title: "The range query on a coin-sized part"
description: >-
  A bare-metal microcontroller with no filesystem, database, or index answers a multi-axis range
  query over its own stored history while a power meter shows what the part draws.
ktma:
  order: 25
  line: "cost-stays-flat"
  products: ["Ktema"]
  platforms: ["bare-metal"]
  shows: >-
    A microcontroller answers a range query over more than one axis of its stored history within
    a measured power budget, with no database, index server, or operating system under the records.
---

## Purpose

To establish that answering a query over history does not need a host, a database, or an index
built beside the records. A bare-metal part keeps its history in its own storage, receives bounds
on time and a second axis, and returns the matching records by coordinate. A meter on the part's
supply is in the frame, so the power cost is read rather than inferred, and the part prints the
working memory the answer used.

## Procedure

1. Load a history into the part's own storage with at least two axes in the layout.
2. Put a meter on the part's supply so its reading is visible in the take.
3. Send a bounded range query over time and a second axis from a host.
4. Print the addresses returned, the reader's working memory, and the meter reading while the query runs.
5. Repeat at a larger history size and put both results side by side.

## Preconditions

- A bare-metal part with enough storage for a history large enough to make a different query cost visible.
- A meter whose reading is legible in the same take.
- A query with bounds on at least two axes.

## Deliverable

A take of the query running on the part, with the returned addresses, the working-memory figure, and the meter reading on screen.

## Verification

The returned records are compared with a host reference over the same history; the power and memory figures come from the meter and the part's own counters.
