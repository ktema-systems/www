---
title: "The chain the robot keeps, checked off the robot"
description: >-
  A die with no processor core recomputes the value behind every identifier the robot's volume
  holds, and refuses an exchanged pair whose total is unchanged.
ktma:
  order: 32
  line: "second-reader"
  products: ["Ktema", "Kletos"]
  platforms: ["host", "fpga"]
  shows: >-
    The robot's own audit reader answers its volume on the robot, and an ECP5 recomputes the
    value behind every identifier the robot wrote, with an exchanged pair refused.
---

## Purpose

To establish that the chain a robot keeps on its own computer is checked by a device that does
not share its execution. The Raspberry Pi 5 hexapod writes its records into a volume on the
robot and its own audit reader answers them at their addresses. That is the device's response.
The verification belongs to a die: an iCESugar-Pro, an ECP5 with no processor core, recomputes
the value behind every identifier the robot wrote and answers on one pin.

The host turns the identifiers into the die's lines. A second file exchanges two packs between
two lines and keeps the same total, so a sum cannot tell the two files apart; the die reads the
lines one at a time and refuses the exchanged pair. The robot's answer and the die's answer are
separate devices reading the same chain.

## Procedure

1. Read the identifiers the robot's volume holds from the robot's own engine, and name the count.
2. Run the robot's audit reader over the same volume on the robot and answer the intent and the
   body-and-arm point at their addresses, each with its origin, creator, time, and an intact
   content hash.
3. Turn the identifiers into the die's lines on the host, and show the count, the lines, the
   rejected count, and the total.
4. Exchange two packs between two lines and show that both files give the same total.
5. Build two images from the same flow, one for the identifiers the robot wrote and one for the
   exchanged pair, and flash each to the die.
6. Read the die's one pin: 0 for the exchanged lines, 1 for the robot's records.

## Preconditions

- A robot on the network whose volume holds records its recorder wrote, with the audit reader
  built for the robot's architecture on the robot.
- A host value mapper that reads the identifiers without recomputing an address.
- An iCESugar-Pro on USB and the ECP5 flow with OSS CAD Suite on PATH.

## Deliverable

A take of the robot's audit reader answering the chain on the robot, and the die recomputing the
value behind every identifier the robot wrote and refusing an exchanged pair whose total is
unchanged.

## Verification

The die checks each line's value against the pack the line carries, one line at a time, so the
refusal is a comparison the die makes and not a statement the host makes about it. The robot's
audit reader and the die read the same chain from different sides: the robot answers what it
wrote, and the die recomputes the values it did not write.

The die does not read the robot's volume and holds no payload bytes; the host derives the lines
from the identifiers the robot printed, so the die verifies the addresses rather than the record
contents.
