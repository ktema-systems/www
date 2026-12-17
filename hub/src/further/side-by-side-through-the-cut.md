---
title: "Side by side through the cut"
description: >-
  A split bench cuts power to two recorders in the middle of work: one keeps a log in a filesystem
  and database and has to recover before it answers, and one keeps its records in its own storage
  and answers by address as soon as power returns.
ktma:
  order: 23
  line: "medium-survives-the-cut"
  products: ["Ktema", "Dokime"]
  platforms: ["bare-metal", "host"]
  shows: >-
    After a sudden power cut, an operator can get the history back without waiting for a filesystem
    or database to repair: a bare-metal controller records into its own flash from an empty start
    and answers by address on the next boot, while a conventional stack beside it must recover or
    lose the write in flight.
---

## Purpose

To put the operator's question at the cut: what can this machine tell me when power returns? A
bare-metal controller starts from an empty flash partition, records what it does into its own
storage, and answers by address on the next boot. Beside it, a conventional recorder keeps a log
through a filesystem and database and has to recover before it can answer. Power is cut at the
moment of a write on both, and the dump the controller leaves is opened on a host byte for byte.

## Procedure

1. Link the C surface into the bare-metal firmware, give it a flash partition of its own, and start it empty. Set the conventional recorder's log path, and run both on the same event sequence.
2. Cut power during writes, at least once inside an in-flight write on each side.
3. Restore power and record what each side does before its first answer, including recovery messages, the addresses and counts the firmware prints, and any lost write.
4. Ask both sides for the last acknowledged event and compare the answer.
5. Dump the controller's partition and compare it byte for byte with the same volume opened on a host.
6. Repeat the cut and show the result with the number of cuts stated with the take.

## Preconditions

- A bare-metal part with a flash partition linked through the C surface, and the chip confirmed on the bench.
- A conventional recorder with a filesystem and database its team would ship, not a deliberately broken one.
- The same events and acknowledgement rule on both recorders.
- A cut that reaches the storage while a write is in flight.

## Deliverable

A side-by-side take of both boots and both answers after each cut, with the recovery output, the record counts, the time to first answer, and the controller's storage opened on a host.

## Verification

Every record each side acknowledged before a cut is compared with what it returns after power returns, the Ktema side answers by coordinate with no repair step, and the volume opened on the host matches the part's storage byte for byte.
