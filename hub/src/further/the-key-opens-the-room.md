---
title: "The key opens the room"
description: >-
  A holder presents a key at the gate, the door opens, and the presentation is written into the
  record as proof of who entered; a missing or wrong key is refused and the refusal is recorded
  too.
ktma:
  order: 28
  line: "cockpit-over-the-record"
  products: ["Ktema", "Kleis"]
  platforms: ["bare-metal", "host"]
  shows: >-
    A holder presents a key, the room opens, and the proof of who entered is written at an address
    that a later reader verifies without trusting the gate.
---

## Purpose

To establish that access is written as a record rather than kept as a local permission. A holder
presents a key to the gate; the gate checks it, opens the room, and records the presentation, the
key identity, and the outcome at a coordinate address. A missing or wrong key keeps the door closed
and records the refusal. A later reader holding the record can say who entered and when without
trusting the gate's own log.

## Procedure

1. Present the holder's key at the gate and show the door open.
2. Read the record for the presentation: holder, key identity, time, and outcome at its address.
3. Present a missing or wrong key and show the door stay closed, then read the refusal at its address.
4. Present a copy whose seal does not match the key the gate expects, and show the gate refuse it.
5. Open the record on a separate reader with no connection to the gate and name who entered and which presentations were refused.

## Preconditions

- A gate or door with a key interface and a record region on the machine that drives it.
- A key identity the holder holds and a seal the gate can check.
- The gate records both allowed and refused presentations, and the record is readable without the gate.

## Deliverable

A take of the gate opening for a valid key and refusing a wrong key, with both presentations read from the record on a separate reader.

## Verification

A second reader resolves each presentation to its address, agrees with the gate on the outcome, and names the holder and the refusal without reading any private log of the gate.
