---
title: "The record outlives the part"
description: >-
  A record written on one architecture is read at the same addresses by another, and the work
  continues from it with no operating system, filesystem, or translation layer.
ktma:
  order: 20
  line: "record-on-the-machine"
  products: ["Ktema"]
  platforms: ["bare-metal"]
  claim: >-
    A record written on one architecture is read at the same addresses by a second, and the work
    continues from it with no operating system, no filesystem, and no translation layer.
---

## Purpose

To establish that the record is the state rather than the runtime: one part writes a run, the record is the only thing the second part receives, and the second part continues the run at the same addresses without a schema, an index, or a conversion step.

## Procedure

1. Put one SPI NOR on the breadboard and wire it to the writer and the reader, one master powered at a time.
2. Have the nRF52840 write a run into the NOR through the C surface, the record at its coordinates, and print the addresses it wrote.
3. Cut the rail at randomized points during writes, restore it, and check that the record boundary is the one the writer declared.
4. Power the writer off, connect the ESP32-C6, open the medium, read the record at its address, and continue the run; print the state it resumes from and the next record it writes.
5. Repeat with the ESP32-S3 and the STM32F7 as readers; compare the record bytes and the answers across the ARM, RISC-V, and Xtensa targets.

## Preconditions

- A shared SPI NOR or FRAM on the breadboard, with the writer and the reader on the same bus and powered alternately.
- The C surface built for the ARM, RISC-V, and Xtensa targets, with the same record layout.
- A writer that stops before the reader takes the bus, so the record is the only handoff.

## Deliverable

A recorded take of the write, the cuts, and the reads on the three architectures, with the byte dump of the medium and the addresses and state each reader prints.

## Verification

A host opens the same dump and answers the same address; its bytes and answer match the readers'.
