---
title: "One bit, named at one address"
description: >-
  A single bit is flipped in a stored record while a reader fetches the history, and the reader
  refuses that record at the coordinate where it happened instead of accepting it.
ktma:
  order: 26
  line: "second-reader"
  products: ["Ktema", "Dokime"]
  platforms: ["bare-metal", "host"]
  shows: >-
    A reader catches a one-bit change to a stored record and names the coordinate where it was
    made, without a central audit server or a second copy of the history.
---

## Purpose

To establish that tamper detection belongs to the read rather than to an audit server, and that a
reader checks the bytes at the call site instead of trusting the writer or the storage. One bit of
one stored record is changed between the medium and the host. The reader recomputes the record's
check from the coordinate and the bytes, refuses that record, and names the coordinate it came
from. Records at other coordinates stay readable, and the device keeps no second audit copy of its
own history. The take also states what a pass over the volume can tell and what it cannot,
including the damage it does not see.

## Procedure

1. Write a record set and show the reader accepting every record and its digest.
2. Change one bit in one record on the medium or in transit through the bridge, and state where the change was made.
3. Have the host fetch and check the same history and print the coordinate it refuses.
4. Read the same coordinate without the check and show the changed bytes arriving as a record.
5. Show that records at other coordinates still answer and that the refused record is not accepted.
6. Change the bit back and show the reader accepting the set again.
7. Reopen the volume and state what a pass over it can tell and what it cannot, including the damage it cannot see.

## Preconditions

- A way to change one bit without rewriting the volume or telling the reader.
- A reader that checks per record coordinate rather than only a total over the set.
- The entry points on the C surface and in the engine, on a real medium rather than a test fixture.
- The original bytes kept for the acceptance run.

## Deliverable

A take of the read before and after the flip, with the refused coordinate named on screen, the rest of the history still answering, and the list of damage a pass over the volume can and cannot see.

## Verification

The reader's verdict changes at the flipped coordinate and nowhere else; the original bytes return the accepted verdict; the pass states the damage it does not catch.
