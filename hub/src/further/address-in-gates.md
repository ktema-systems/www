---
title: "Address derivation in gates"
description: >-
  The place a record belongs is worked out again in hardware, with no processor in the path, so the
  answer can be checked by a second method.
ktma:
  order: 14
  line: "second-reader"
  products: ["Ktema", "Dokime"]
  platforms: ["fpga"]
  shows: >-
    A reader can confirm where a record belongs from the record itself, using hardware that shares
    no processor or software with the writer.
---


## Procedure

1. Derive the content hash and the base-11172 address from the record, in the fabric.
2. Hand the die a record and the address the host derived, and compare the two.
3. Change one byte of the record and confirm the die derives another address.
4. Report the resources and the clock the design takes on the part.

## Preconditions

- The derivation as a new top in the demonstration directory, never in the standard RTL.
- A record set whose addresses both sides derive.

## Deliverable

A take of the die deriving addresses, with the resources and the timing beside the disagreement.

## Verification

A gate-level recomputation compared with the host.
