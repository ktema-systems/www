---
title: "Ktema Systems 2027: One Contract, From Field Toward Space"
description: "One deterministic contract across progressively harsher physical constraints: PoC field deployments, standalone robotics through Mechane, and orbit as a longer horizon."
date: 2027-01-01
---

A hard power cut on a bench leaves a direct device read before a log buffer can flush. We are starting 2027 from that problem: opening trial PoCs beside existing systems, taking the same contract into Mechane, and keeping orbit in view further out.

We spent 2026 putting the research base and lower infrastructure together, including the engine, the contracts, and measurements on real hardware. This year we bring that work to teams outside our own bench and put the direction on the record.

Every act writes to an address derived from its contents, policy sits in front of execution, and any reader can verify what happened without trusting the writer. Pushing past clean power and steady links forces us to assume less and demand more proof.

## Field validation through PoC deployments

Early 2027 is mostly trial PoCs. Teams can start with Ktema for state and records, then add Kletos for execution and Krisis for policy if needed, running one to three components as a sidecar next to the OS, database, and control stack already in place. A trial only has to answer plain questions: does a direct read survive a hard power cut, does a gate stop an out-of-bounds action and log the refusal before it runs, and can we publish both what held and what broke. Terms are on the [release page](https://hub.ktema.systems/release/).

## Physical escalation: standalone robotics through Mechane

Moving parts bring a different set of headaches: real-time loops, bus contention, and hardware interlocks. Mechane is where we take that load. Our starting point was an off-the-shelf walking robot whose controller only exposed part of the joint state, which gave an independent verifier its first real target. A reader with no processor core already recomputes that record chain in a [published take](https://hub.ktema.systems/os-rpi5-icesugarpro-verify/). Next we want tighter alignment with ROS 2 and the safety and regulatory workflows around it, so records, boundaries, and audit trails fit compliance work naturally. We also plan to move onto force and impedance hardware, starting with a single joint, and use the contention and snapshot numbers there to shape what our own silicon should absorb.

## Orbit on the horizon

Content-addressed records and independent checks matter most when power drops, links fail, and clocks drift, so orbit belongs in our long view. We do not have a flight program, a settled mission plan, flight heritage, TRL 9 readiness, or radiation qualification. If real spacecraft work ever opens up, sitting beside non-critical payloads as a sidecar audit path makes more sense than touching flight computers, command and data handling, or attitude control.

## Publishing the evidence

Whether on a bench, a robot joint, or a distant horizon, the underlying question is the same. As milestones finish, we will put out benchmarks, or the failure modes we ran into.

## Discuss a PoC

If you run embedded, robotics, or orbital payload work and want to test a sidecar record path under real faults, email [poc@ktema.systems](mailto:poc@ktema.systems).
