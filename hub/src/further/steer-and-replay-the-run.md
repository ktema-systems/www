---
title: "Steer and replay the run"
description: >-
  An operator observes a live run in one space, steers one step, and replays the same run on
  another machine from the record alone, with every step, reading, and reach at one address.
ktma:
  order: 29
  line: "cockpit-over-the-record"
  products: ["Ktema", "Kletos", "Delta"]
  platforms: ["browser", "host"]
  shows: >-
    An operator can watch a run, steer it from the cockpit, and replay the same run elsewhere from
    its records, with every step and reading resolving at one address.
---

## Purpose

To establish that the cockpit reads and steers the same record the machines write, and that a
finished run replays from the record rather than from a screen's copy. A small cell runs under
Kletos while Delta observes its steps and readings. The operator sends one steered action from the
cockpit and the outcome lands at its address. The run is then replayed on another host from the
records alone, and every step, reading, and action resolves at the same address.

## Procedure

1. Start a small multi-step run across at least one machine and one agent or operator action, with every step and reading written to the record.
2. Open the cockpit and show the run's machines, steps, readings, and people from the same records.
3. Send one steering action from the cockpit and show its request and outcome at their addresses.
4. Copy the record set to a second host with no live connection to the first.
5. Replay the run from the record on the second host and compare the steps, readings, and addresses with the live view.

## Preconditions

- A run with at least one machine, one reading, and one action an operator can steer.
- A cockpit build that reads the record rather than a private database.
- A second host that opens the same record set with no connection to the run.

## Deliverable

A take of the live run in the cockpit, the steered action and its outcome, and the same run replayed on the second host with the same addresses.

## Verification

Every step, reading, and action shown in the cockpit resolves to an address in the record; the replay reproduces the same steps and addresses and writes no record of its own.
