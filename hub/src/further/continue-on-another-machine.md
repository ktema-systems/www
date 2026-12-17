---
title: "Continue the run on another machine"
description: >-
  An operator steps into a running job on one machine and continues it on a second from the same
  record address, with the request, progress, and limits intact.
ktma:
  order: 27
  line: "cockpit-over-the-record"
  products: ["Ktema", "Kletos", "Delta", "Telos"]
  platforms: ["host", "bare-metal"]
  shows: >-
    An operator can take over a job already in progress on another machine and continue it from
    the same record, with no replay, no lost position, and no second history.
---

## Purpose

To establish that continuity belongs to the record rather than to the machine that started the
job. A job starts on one machine and writes its request, steps, and current position as records.
An operator opens the same run on a second machine, reads that record, and continues the next step
there. The first machine is stopped or disconnected before the continuation, so the second machine
can only have continued from the record.

## Procedure

1. Start a multi-step job on the first machine and record its request, steps, and position as it runs.
2. Open the run on the second machine and show the same address, step, and progress.
3. Stop or disconnect the first machine before the next step can run.
4. Continue the job on the second machine and show the new step and outcome at their addresses.
5. Open the history on the first machine or a third reader and show one run, one address sequence, and one next step.

## Preconditions

- A job with at least one step after the point where the operator takes over.
- Two machines that open the same record contract and reach the same stored history.
- The first machine stopped or disconnected before continuation, so no duplicate execution writes a second outcome.

## Deliverable

A recorded take of the handover: the job starts on one machine, the second takes over from the same record, and the history shows one sequence of steps.

## Verification

The second machine's step continues from the address and position the first machine wrote; the record shows one outcome for each step, and every step resolves at its address.
