---
title: "Side by side through the cut"
description: >-
  A split bench cuts power to two recorders in the middle of work: one keeps a log in a filesystem
  and database and has to recover before it answers, and one keeps its records in its own storage
  and answers by address as soon as power returns.
ktma:
  order: 23
  line: "medium-survives-the-cut"
  products: ["Ktema"]
  platforms: ["bare-metal", "host"]
  shows: >-
    After a sudden power cut, an operator can get the history back without waiting for a filesystem
    or database to repair, while a conventional stack beside it must recover or lose the write in
    flight.
---

## Purpose

To put the operator's question at the cut: what can this machine tell me when power returns? Two
recorders run beside each other, one keeping a log through a filesystem and database, one keeping
records at coordinates in its own storage. Power is cut at the moment of a write on both. On return,
the first has recovery to finish before it can answer; the second opens its storage by address. The
demonstration compares the answer the operator gets and what it costs to reach it, with the
conventional stack configured as a team would ship it.

## Procedure

1. Run both recorders on the same event sequence, with each side's log path stated on screen.
2. Cut power during writes, at least once inside an in-flight write on each side.
3. Restore power and record what each side does before its first answer, including recovery messages and any lost write.
4. Ask both sides for the last acknowledged event and compare the answer.
5. Repeat the cut and show the result with the number of cuts stated with the take.

## Preconditions

- A conventional recorder with a filesystem and database its team would ship, not a deliberately broken one.
- The same events and acknowledgement rule on both recorders.
- A cut that reaches the storage while a write is in flight.

## Deliverable

A side-by-side take of both boots and both answers after each cut, with the recovery output, the record counts, and the time to first answer visible.

## Verification

Every record each side acknowledged before a cut is compared with what it returns after power returns; the Ktema side answers by coordinate with no repair step.
