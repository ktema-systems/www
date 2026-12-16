---
title: The light for a value outside the alphabet
description: Months after a field incident, the record is still at one address, and independent hardware confirms the values were not altered, refusing one the system could never have written.
date: "2026-11-15"
ktma:
  platforms: [fpga]
  products: [Ktema]
  poster: /proofs/fpga.jpg
  posterAlt: The iCESugar-Pro on the bench, lit and connected, with the ECP5 under the RGB LED that carries the verdict.
  demonstration: /fpga
---

A valve station in a field with no network writes its line pressure once a second for an hour. At
14:02:05 the pressure falls, and the station writes what that second meant as well as what it
measured: the limit it was given, the intent it acted on, and the fact the intent produced. Six
months later the audit asks for that one address and gets all four records back without a search.

The same run asks a separate piece of hardware whether the stored values are ones the system could
have written. It checks two things: every value has to fit the range the system uses, and the
values have to reach the total computed elsewhere. One side divides and the other multiplies by a
reciprocal, so agreement is two methods reaching one answer.

One value is then changed to one the system could never have written. The board counts it as
invalid and keeps it out of the sum; its light turns red. With the station's own values the light
is green.

A sum over the set would not survive the same test. Two files with values exchanged between them have
the same total, and the hardware's answer is a property of each line rather than of the set.

The hardware is an iCESugar-Pro with an ECP5-25F on it. The run hands it 512 addresses, twenty values
each, and the host computes the matching total as 00035CC3 over 10,240 values.
