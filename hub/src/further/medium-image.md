---
title: "The medium read off the device"
description: >-
  A machine's storage is copied off and opened on another computer, so an auditor can read the
  history without the machine or a network.
ktma:
  order: 11
  line: "medium-survives-the-cut"
  products: ["Ktema"]
  platforms: ["host"]
  shows: >-
    A history copied off a device can be read on another machine, and one address returns the
    record with the time the device wrote it.
---


## Procedure

1. Take the dump the side-by-side cut demonstration produces.
2. Open it on a host with the audit tool and list the addresses it holds.
3. Ask one address and print the origin, the creator, and the time the node stamped.
4. Ask the same address on the device itself, and put the two answers side by side.

## Preconditions

- The dump from the side-by-side cut demonstration.
- The address list the audit tool prints, which a device log does not otherwise hand over.

## Deliverable

A terminal take: one address asked on two machines, with the same record and the same time back from each.

## Verification

An audit of a dumped partition.
