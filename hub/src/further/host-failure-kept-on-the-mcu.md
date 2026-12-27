---
title: "The host's failure point, kept on the MCU"
description: >-
  A companion MCU records a host's failure point as it happens, restarts the host at the last
  good event, and an FPGA confirms the data chain and the restore point are valid.
ktma:
  order: 11
  line: "medium-survives-the-cut"
  products: ["Ktema", "Dokime"]
  platforms: ["host", "bare-metal", "fpga"]
  shows: >-
    When the host side of a dual NPU-and-MCU board fails in the middle of work, the MCU black box
    beside it keeps the failure point in real time and gives back the last good event, while an
    FPGA captures the failure edge and confirms the existing data chain and the restore point.
---

## Purpose

To put a witness beside the host that does not depend on the host coming back. A host
processor with an NPU fails in the middle of work, whether the process stops, the system
crashes, or its rail drops. A bare-metal MCU on the same board records the host's steps and the
failure point into its own flash as they happen. An FPGA on its own clock latches the failure
edge and the return edge, so the capture is independent of both sides' software clocks. On
restart the MCU answers the last valid event at once, the host resumes from that restore point,
and the FPGA independently confirms that the data chain the host had written and the restore
point the MCU names are valid.

## Procedure

1. Run a workload on the host that writes its steps into a record chain and keeps a restore
   point at the last good event.
2. Have the MCU record the host's progress in real time, and the FPGA latch the rail's down and
   up edges in its own clock. The console prints those edge times as its power lines, and the
   footage's dark window and the console's cut and return lines must land within one frame of
   each other.
3. Print one ledger line per run with a cut id, the last valid index on each side, the drop and
   retry counters, the capture reference to the FPGA's edge record, and the answer boundaries:
   the MCU's reset-to-answer cycles, and the host's boot and driver setup split from the
   journal replay and the integrity check.
4. Fail the host while a write is in flight, once with a process stop, once with a system
   crash, and once with the host rail cut.
5. Restart the host; the MCU answers the failure point and the restore point from its own flash
   before the host's stack is up, and the host resumes the chain from the restore point.
6. Hand the chain and the restore point to the FPGA, which recomputes their addresses and
   refuses a restore point or a chain link that does not hold.
7. Repeat at the same event rate with both write queues saturated, under its own tag with the
   same ledger line, and link the failure and partial-commit cases to the sweep runs under the
   same audit schema.

## Preconditions

- A board with a host processor (NPU SoC) and a bare-metal companion MCU on one board, and an
  FPGA reader beside them on its own clock.
- A record chain on the host with a restore point the MCU can name.
- A recording path on the MCU that runs while the host is down.
- An FPGA witness that latches the rail edges and an FPGA reader that recomputes the chain's
  addresses and the restore point from the record.
- A failure injection that reaches the host while a write is in flight.

## Deliverable

A take of the host's failure, the MCU's answer from its own flash, the host's restore to the
last good event, and the FPGA's verdict on the existing data chain and the restore point, with
the ledger line, the FPGA edge capture, and the two rates shown together.

## Verification

The last valid index, the failure point, and the restore point agree across the MCU, the host
after restart, and the FPGA. The FPGA edge times bracket both sides' last valid commits, and
the console's cut and return lines match the footage's dark and return frames within one frame.
Every
chain link and the restore point recompute to their addresses, a tampered restore point is
refused, and the ledger line is the same schema across the rates and the sweep links.
