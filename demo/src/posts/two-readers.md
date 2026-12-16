---
title: Two readers, one power cut
description: A flight controller with no operating system records a flight, independent hardware verifies the record without sharing the writer's software, and the power is cut between the two.
date: "2026-11-17"
ktma:
  platforms: [bare-metal, fpga]
  products: [Ktema]
  poster: /proofs/witness.jpg
  posterAlt: The LiteWing flight controller on the left and the iCESugar-Pro on the right, the ECP5 lit green after the die agreed with the record set.
  demonstration: /witness
---

A flight controller that records what a drone did has to keep that record without a computer or a
database under it. On this machine the firmware writes the record into the controller's own storage
while it flies. The place a record is stored is computed from the record itself, so nothing has to
be indexed or kept consistent. The controller is an ESP32-S3 with no operating system under it.

The flight layout has four axes: flight, subsystem, event, and severity. The controller writes one
record at each point and reads every one of them back by its own address in the same boot. A couple
of range queries follow, answered from the record keys alone.

A host then carries the identifiers the controller printed, unchanged, to a separate piece of
hardware, an ECP5 on an iCESugar-Pro. It recomputes the value behind each line and compares the
result with the pack the line carries. Its answer is one light: green when every line agrees, red
when one does not. The two implementations share nothing but the identifiers, because the host
divides and the die multiplies by a reciprocal.

The control is the same set of lines with two packs exchanged. Every value stays where it was and the
total over the set is unchanged, so a sum over the set cannot tell the two files apart. The hardware
can, because it does not read the total: it names the two lines that moved and answers red. Handing
it the lines the controller wrote returns green.

The drone's switch then cuts the drone's rail, the serial bridge included; the hardware stays powered
from the host. On the next boot the controller reads its records from the storage it was writing
to, by the same addresses, and the hardware still holds its answer.
