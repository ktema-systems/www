---
title: "The record a power cut leaves"
description: >-
  Power is cut in the middle of writing. When it returns, the machine opens its own storage and
  keeps every record that was written before the cut, with no index to repair.
ktma:
  kind: "run"
  line: "medium-survives-the-cut"
  products: ["Ktema"]
  platforms: ["bare-metal"]
  basis: ["reference"]
  command: "verify/c6/cut.sh"
  source: "verify/c6"
  href: "https://asciinema.org/a/9AEGofoKPedipAZp"
  video: "https://pub-836aff2583c345ec8edfbd9fc6083ef0.r2.dev/demo/run-c6-cut/20261210-024728.mp4"
  poster: "/proofs/c6-cut.png"
  posterAlt: >-
    A terminal running the cut: the board writes record after record, the hub switches its power
    off, and the boot after it reports the records it kept.
---

A power cut in the middle of work is the moment a history is most likely to break. This run writes
record after record into the machine's own storage and cuts power at an arbitrary moment of that
work; the next start opens the storage by itself and reports what it kept.

The board writes into its own flash and names each record as it lands. The hub switches that
board's power off at an arbitrary moment of the work. The boot after the power returns opens the
region by itself and reports what it kept.

The volume refuses when the region is full rather than retiring its oldest record, so the count after the cut is the set the part kept and not the newest few of a longer run. What the cut takes is the write in flight: every record the board named before the power went is still there, and the boot after it says so.

The board finds the hub port its bridge sits on from the hub's own listing, so a cable moved to another port does not move the check. It switches that port's power, not the machine's, which is what makes the cut land inside the work rather than between two runs. The boot after the cut names the part from its eFuse, and the gate holds that MAC against the one the flasher read before the run, so the identity survives the cut with the record.

Two limits belong with the numbers. The cut is one instant, and a run reports one of them, so this is a case rather than a sweep of cut points; the sweep is the region check on the host, where every byte of the last record is cut in turn. And the reader watches the board before the cut and after it rather than across it, because the port is gone while the power is, so the records written between the window and the cut are counted in the boot after it and were not named to the reader.
