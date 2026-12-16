---
title: "Fleet operations"
description: >-
  The operating view of a fleet: a drill, the machines in it, the ground they cover and the people
  running them appear on one screen, and every step traces back to a single record. Read-only, on a
  synthetic data set.
ktma:
  line: "cockpit-over-the-record"
  order: 2
  kind: "live"
  products: ["Kletos", "Delta"]
  platforms: ["browser", "host"]
  shows: >-
    Every step, sensor reading and operator action in a fleet is tied to one record that an auditor
    can find later, with no network needed to look it up.
  source: "https://delta.demo.ktema.systems/"
  poster: "/delta-run.jpg"
  posterAlt: >-
    Delta's cockpit over Rescue Wing: Island Fire. The intents and records on the left, the cell
    view of survey, thermal, photo and relay drones with crawlers and boats in the middle, the
    island and its shoreline on the right, and the timeline below.
---

## About this screen

- Delta is the operating layer of the stack: one space where a fleet, a cell, and the people running them are read together.
- It reads the record. It does not keep it: the engine that keeps a record and answers from it is Ktema, and it is not part of this screen.
- Execution and judgment are other layers. Kletos turns an ask into verified work, and Krisis decides what the work may do.
- Transport and authorization are other layers too. Telos moves live state, and Kleis proves who was in control.
- This deployment is read-only. No command reaches a machine, and nothing here writes to a fleet.
- It can run over any backend. On the Ktema stack it is the accountable cockpit, reading the record the engine keeps.
- Every campaign, machine, reading, and operator in this demonstration is synthetic. Delta is planned to be open source.
