---
title: "Integration with a shipped RTOS"
description: "A product that already runs an operating system adds the record layer as one module and one storage partition, without rewriting the drivers it ships today."
ktma:
  order: 16
  line: "attaches-to-what-a-team-ships"
  products: ["Ktema"]
  platforms: ["rtos"]
  shows: >-
    A product that already runs an operating system adds the record layer as one module and one
    storage partition, without rewriting its drivers.
---


## Procedure

1. Wrap the engine as a module of one RTOS build for one board.
2. Hand it a flash partition and the clocks the RTOS already keeps.
3. Write from a task, reboot, and read back by address.
4. Run the bare-metal scenario on this build too, and compare the two volumes byte for byte.

## Preconditions

- A board the RTOS supports with a spare partition.
- A decision on which RTOS build is first, which the same work answers for the others.

## Deliverable

A take of the module inside a firmware the team did not write for us, and the volume it produced.

## Verification

An integration check on one board.
