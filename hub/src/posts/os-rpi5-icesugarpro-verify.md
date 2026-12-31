---
title: "The robot answers its own history, and a die checks it"
description: >-
  A robot answers for its own work on the machine that did it, and a part with no processor core
  checks that answer, refusing a false chain that keeps the same total.
ktma:
  id: "os_fpga-rpi5-icesugarpro-verify"
  line: "second-reader"
  order: -4
  kind: "video"
  products: ["Ktema", "Kletos"]
  platforms: ["host", "fpga"]
  surfaces: ["cli"]
  basis: ["gate"]
  shows: >-
    The robot's own reader answers its movement history on the robot, and a part that shares no
    code with it recomputes every record it wrote, rejecting a false chain whose total still adds
    up.
  evidence: >-
    One take: the robot plays its fieldwork plan and writes one point of all twenty-three joints
    per movement into its own volume; its audit reader answers the chain on the robot; a die with
    no processor core refuses two exchanged packs that keep the same total and accepts the robot's
    records.
  source: "https://pub-836aff2583c345ec8edfbd9fc6083ef0.r2.dev/demo/os_fpga-rpi5_icesugarpro-verify/20261231-193800.mp4"
  poster: "/proofs/os-fpga-rpi5-icesugarpro-verify.jpg"
  posterAlt: >-
    The hexapod in close-up on a dark backdrop, arm raised and legs spread mid-stride, with the
    controller's blue and red lights lit.
  facts:
    - label: "Response"
      value: "the robot's own audit reader answers each record at its address on the robot, with origin, creator, time, and integrity intact"
    - label: "Verification"
      value: "a part with no processor core recomputes the value behind every identifier the robot printed and answers on one pin"
    - label: "Refusal"
      value: "two packs exchanged between lines keep the same total; the die answers 0 for that file and 1 for the robot's records"
    - label: "Boundary"
      value: "the die holds no payload bytes and reads no volume; the host derives its lines from the identifiers the robot printed"
    - label: "Each movement"
      value: "one point of all twenty-three joints at its own address"
    - label: "Platforms"
      value: "Raspberry Pi 5 (BCM2712) holds the volume and the audit reader; iCESugar-Pro ECP5-25F carries the die"
---

## A robot that can prove what it did

A robot can keep the proof of its own work on the machine that did it, and have a second device
that shares none of its code check that proof. That is what this take shows.

A robot works where the bench computer that programmed it is not. When its owner, its insurer, or
an auditor later asks what it did, the answer has to come from the machine itself and be checkable
without trusting the machine's own software. A log written to a workstation can be rewritten there.
A record that only the writer can read gives no second opinion.

Each movement of the fieldwork plan ends at one point of all twenty-three joints, body and arm, at
one instant, written at an address derived from it, and the intent that names the plan goes into
the same volume. The robot's own reader answers that chain on the robot. A part that carries no
processor core and shares no code with the robot recomputes the value behind every identifier the
robot printed and answers on one pin. The robot's answer is the response; the other part's answer
is the verification.

## What your system gets

- **An answer where the machine stands.** The robot's own audit reader answers its records at
  their addresses on the robot, with no workstation, mount, or service beside it.
- **A check that shares nothing with the writer.** The die holds no payload bytes and reads no
  volume. It recomputes the value behind each identifier the robot printed.
- **A refusal a total cannot produce.** Exchanging two packs between lines keeps every sum the
  same; the die still refuses that file. A sum over the set is not the check.
- **Two devices, two answers.** The response belongs to the device that wrote the chain, and the
  verification belongs to a device that does not share its execution.

## What happens in the take

1. The robot plays the fieldwork plan: it rises, runs, walks, squats and springs over a step,
   turns, then reaches, lowers, grips, lifts, places, releases, and homes the arm. Each movement
   leaves one point of all twenty-three joints at its own address.
2. The host reads the identifiers the robot's volume holds from the robot's own engine. Only the
   identifiers leave the robot.
3. The robot's audit reader answers the intent and the final body-and-arm point at their addresses
   on the robot, each with its origin, creator, time, and an integrity check that holds.
4. The host turns the identifiers into the die's lines. A second file exchanges the packs of two
   lines and keeps the same total.
5. The host builds two images from the same flow and flashes each to the die. The die compares
   each line's value with the pack the line carries and answers on one pin.
6. The die answers 0 for the exchanged pair and 1 for the robot's records. The chain the robot
   keeps is answered on the robot and recomputed by a part with no processor core.

## Two readers, one chain

| Hardware | Role | Architecture | Toolchain |
| --- | --- | --- | --- |
| Raspberry Pi 5 | Runs the robot, holds the volume, and answers the chain with its own audit reader | BCM2712, Arm Cortex-A76 | Ktema engine and audit reader on aarch64 Debian |
| iCESugar-Pro | Recomputes the value behind each identifier from the lines the host derives | ECP5-25F, no processor core | Gate flow, two images built from the same flow |
| Host | Reads the identifiers from the robot's engine, derives the die's lines, and builds the images | Host | `values` and the shared take tools |

The die shares no code with the robot: the robot answers what it wrote, and the die recomputes the
values it did not write.

## How the die checks the chain

Each record address is a sequence of small values. The host writes every value as a line carrying
the value and the short three-part code it decodes to.

The die has no processor and no program. It walks the lines from its own memory, rebuilds each
code from its value in gates, and compares it with the code on the same line. One mismatched line
is enough for its output pin to answer 0.

Swapping the codes of two lines leaves the total of the codes unchanged, `212018304`, so a sum
over the set still adds up. The line-by-line comparison sees the two lines that moved, refuses
that file, and answers 1 for the robot's chain.

## Scope and limits

- Covered here: a robot answering its own movement chain at its addresses on the robot, and a
  die with no processor core recomputing the value behind every identifier the robot printed,
  with an exchanged pair refused and the robot's chain accepted.
- The die does not read the robot's volume and holds no payload bytes. The host derives the lines
  from the identifiers the robot printed, so the die verifies the addresses of the chain rather
  than its record contents.
- The take shows one chain on one robot. The movement it covers is the fieldwork plan the package
  holds, and it makes no claim about locomotion beyond the movement shown.
- The bench is filmed with two phone cameras. The camera is the record of the take; it takes no
  part in the chain.
- Related takes: [the robot record on its own computer](/runs/spiderpi-servo/) and [the fieldwork
  plan that precedes this chain](/os-rpi5-spiderpi-agent/).

## Questions

**Does the robot need a host to answer?**
No. Its own audit reader opens its volume on the robot and answers each record at its address
with its origin, creator, time, and an integrity check. The host reads identifiers from the robot's
engine; the answer stays on the robot.

**What does the die receive?**
The identifiers the robot printed, as lines with a value and a pack. The die holds no payload
bytes and reads no volume.

**What does the exchanged pair prove?**
That a total over the set is not a check. Two packs move between lines, every sum stays the same,
and the die still refuses that file. The comparison happens per line on the die.

**Does the die share code with the robot?**
No. The die has no processor core and runs a gate-level flow. The host derives the lines; the die
compares what it decodes with the pack each line carries.

**What is the difference between the response and the verification?**
The response is the device answering what it wrote. The verification is a device that does not
share the robot's execution recomputing the value behind what it wrote. A device's own answer
shows its records are readable; the second reader is what makes the chain checkable.
