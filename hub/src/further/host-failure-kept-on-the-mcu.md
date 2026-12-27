---
title: "The host's broken state, restored by the MCU"
description: >-
  A power cut leaves the host's database inconsistent; the companion MCU holds the chain and the
  restore point, the host rebuilds from it, and an FPGA confirms the result.
ktma:
  order: 11
  line: "medium-survives-the-cut"
  products: ["Ktema", "Dokime"]
  platforms: ["host", "bare-metal", "fpga"]
  shows: >-
    After a power cut breaks the host's database on a dual NPU-and-MCU board, the MCU's own flash
    names the last valid event and the restore point, the host rebuilds to it, and an FPGA
    independently confirms the chain, the restore point, and the restored state.
---

## Purpose

To close the loop between a broken host and an independent copy of its history. Both sides
run at the same event rate: the host writes the event sequence into its file log and SQLite,
and the bare-metal MCU on the same board writes the same sequence into its own flash. A
power cut lands inside a write, and the host's database is left broken or behind while the
MCU holds the chain to its last valid event. The FPGA latches the rail's fall and return in
its own clock. The host is restored from the chain to the MCU's restore point, and the FPGA
confirms the chain, the restore point, and the restored state on its own arithmetic.

## Procedure

1. Run both recorders at the same event rate, so the two chains cover the same events and
   the comparison is by index on equal ground. The host writes the file log and SQLite; the
   MCU writes the same events into its flash.
2. Cut the host rail while a write is in flight. The FPGA latches the rail's fall and return
   in its own 25 MHz clock and the console prints those edge times as its power lines.
3. Show the divergence: the host's SQL count, fold, and integrity against the MCU's chain
   and last valid index. The in-flight event is absent from the database and the journal is
   hot; the MCU's chain ends at its last valid event.
4. Restore: the MCU answers the failure point and the restore point from its own flash, and
   the host rebuilds its SQL state from the record chain up to that restore point. Print
   the restored count, fold, and integrity beside the broken ones.
5. Confirm on the FPGA: it recomputes the chain's addresses and the restore point from the
   record, checks the restored host matches, and refuses a tampered restore point.
6. Print one ledger line with the cut id, the FPGA edge times and capture reference, the
   broken and restored indices on each side, the restore point, the drop and retry counters,
   and the verdicts.
7. Repeat at the same rate with the queues saturated under its own tag, and link the sweep
   and partial-commit cases under the same audit schema.

## Preconditions

- A board with a host processor (NPU SoC) and a bare-metal companion MCU on one board, and
  an FPGA on its own clock beside them.
- The same event rate on both sides, so one chain is the full copy of the other.
- A record chain the host can rebuild its SQL state from, and a restore point the MCU can
  name.
- An FPGA that latches the rail's edges and recomputes the chain's addresses and the
  restore point from the record.
- A failure injection that reaches the host while a write is in flight.

## Deliverable

A take of the broken host state, the MCU's restore point, the restore, and the FPGA's
verdict on the chain, the restore point, and the restored state, with the ledger line and
the witness capture shown together.

## Verification

The MCU's last valid index, the restore point, and the restored host agree in count, fold,
and integrity, and the FPGA recomputes every chain link and the restore point to their
addresses. A tampered restore point is refused. The FPGA edge times bracket the last valid
commits on both sides, and the console's cut and return lines match the footage's dark and
return frames within one frame.
