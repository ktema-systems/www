---
title: "The record round trip"
description: "A short walk through writing, querying by time, and listing a record, ending at the same result the device check reaches."
ktma:
  kind: "run"
  line: "record-on-the-machine"
  products: ["Ktema"]
  platforms: ["host"]
  surfaces: ["cli"]
  command: "target/debug/ktema-sim verify/scenarios/smoke.txt target/demo/smoke --reset"
  href: "https://asciinema.org/a/mysRyRmijvsN4OKB"
  poster: "/proofs/smoke.png"
  posterAlt: >-
    A terminal replaying the scenario: writes at two clocks, window queries, a listing and a flush,
    ending on the digest 0x299bd5d0e1821fab.
  video: "https://pub-836aff2583c345ec8edfbd9fc6083ef0.r2.dev/demo/run-smoke/20261123-011024.mp4"
---

A short scenario over a volume: writes at two clocks, window queries over the time axis, a listing and a flush. Each step states what it expects, and the run reports each one as it happens.

The run ends on the digest 0x299bd5d0e1821fab, the same digest the device tier and the host converge on. The scenario is a text file: the run and the device-tier check read the same source.
