---
title: "Attaching to what a team ships"
description: >-
  A product that already runs an RTOS adds the record layer as one module and one storage
  partition without rewriting its drivers, and a certified kernel adds it through a written
  boundary that keeps its certificate with its owner.
ktma:
  order: 16
  line: "attaches-to-what-a-team-ships"
  products: ["Ktema"]
  platforms: ["rtos", "microkernel"]
  shows: >-
    A product team can attach the record layer to the operating system it already ships, through
    one module and one partition on an RTOS build or a written seam at a certified kernel
    boundary, and keep its drivers and certificate where they are.
---

## Purpose

To establish how the layer reaches a product that already has an operating system without taking
ownership of it. On an RTOS build the layer arrives as one module and one storage partition,
leaving the drivers, scheduler, and existing firmware where they are. On a certified kernel it
arrives as a written medium contract, reviewed by the kernel owner, and the certificate stays with
its owner.

## Procedure

1. Wrap the engine as a module of one RTOS build for one board.
2. Hand it a flash partition and the clocks the RTOS already keeps.
3. Write from a task, reboot, and read back by address.
4. Run the bare-metal scenario on this build too, and compare the two volumes byte for byte.
5. For a certified kernel, state the medium contract in the kernel vocabulary: what a component supplies, and what it may assume.
6. Name what this layer does not provide and will not: isolation, attestation, scheduling.
7. Map one example call by call to the contract and take the seam to the kernel owner for review before any implementation is proposed.

## Preconditions

- A board the RTOS supports with a spare partition, and a decision on which RTOS build is first.
- A counterpart who owns a certified kernel build, with their review of the seam.

## Deliverable

A take of the module inside a firmware the team did not write for us and the volume it produced; for the kernel track, a written seam reviewed by the layer that owns the certificate.

## Verification

An integration check on one board; the seam is verified by the review of the layer that owns the certificate.
