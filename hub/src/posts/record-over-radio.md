---
title: "End-to-end proof survives the air link"
description: >-
  A split-screen recording with a console on the left and two camera views stacked on the right,
  one above the other: a field device with no connection to a host answers from its own flash over
  its own radio link, a second part carries the frames without reading the record, and the host
  verifies the same bytes by coordinate.
ktma:
  id: "mcu-litewing_esp32c6-radio"
  line: "record-crosses-the-link"
  order: -1
  kind: "video"
  products: ["Aether", "Ktema"]
  platforms: ["bare-metal"]
  shows: >-
    A machine in the field keeps its own history on its own flash and answers by coordinate, so an
    operator can read and verify what it did over the radio it already carries, with a second part
    moving frames without reading them, no enclosure to open, no service port to add, and no
    filesystem, index, or database to recover.
  evidence: >-
    One take: a battery-powered drone answers a host from its own flash over ESP-NOW, a constrained
    second part bridges the link without reading the record, and the host folds the writer's digest
    and audits the same bytes by coordinate with no board in the path.
  source: "https://pub-836aff2583c345ec8edfbd9fc6083ef0.r2.dev/demo/mcu-litewing_esp32c6-radio/20261217-162442-v2.mp4"
  poster: "/proofs/record-over-radio.jpg"
  posterAlt: >-
    Two photographs side by side: the LiteWing ESP32-S3 drone on the left and the ESP32-C6 on the
    right, with an arrow between them marking the exchange.
  facts:
    - label: "History"
      value: "the drone's own flash, answered by coordinate while the drone runs on its own battery with no cable to the host"
    - label: "Path"
      value: "the drone's flash to a host over ESP-NOW, with no filesystem, index, database, or server to mount, repair, or restart"
    - label: "Bridge"
      value: "an ESP32-C6 moves frames between the host's serial port and the radio without reading the record"
    - label: "Check"
      value: "the host reads the same records by coordinate, folds the same digest as the writer, and audits the same bytes with no board in the path"
    - label: "Link"
      value: "ESP-NOW on Wi-Fi channel 6 (2437 MHz), one broadcast channel"
---

## The radio is the path

An operator who reaches a field machine should not have to open an enclosure, add a service port, or
restore a database to learn what the machine did. The radio is the path to the record. The history
stays in the machine's own flash at addresses computed from its coordinates, and a second part moves
the frames across the link without reading them. The host verifies the bytes it received on its own.

The take puts that arrangement on screen. A drone on its own battery answers from its own flash. A
constrained bridge carries frames between the host's serial port and the radio. The host asks for
the record identifiers, folds them into a digest, reads the records by coordinate, and audits the
same bytes with no board in the path. The writer, bridge, and host are different machines, and the
record crosses between them with no format translation.

## What your system gets

- **An operator reads the machine where it stands:** the record answers from the device that wrote
  it, with no enclosure to open and no service port to add.
- **The radio carries frames while the history stays on the machine:** the bridge moves them
  without interpreting the record, so another part can sit between the device and the operator
  without becoming the place the record is defined.
- **The host verifies what it received:** it reads the same records by coordinate, folds the same
  digest as the writer, and audits the same bytes with no board in the path.
- **The path adds no filesystem, index, database, or server:** there is nothing to mount, repair,
  or restart between the incident and the answer.

## What happens in the demo

One take on a drone, a bridge, and a host, with a radio link in place of the wire.

1. **The drone holds its history.** The drone keeps its records in its own flash, runs on its own
   battery, and answers by coordinate. Its USB cable is removed for the take, and the only board on
   the host's USB is the bridge.
2. **The props show the cue.** The host sends a cue over the radio. The drone answers it, checks
   each prop alone at the slowest speed that turns it, and counts one, two, three, four. All four
   keep turning while the host reads and count down when it stops. The pulses are a visible signal
   for the cameras and carry no record.
3. **The radio carries the question.** A constrained bridge connects the host's serial port to the
   ESP-NOW link and moves one frame at a time. It does not read the record.
4. **The host asks and checks.** The host asks for the identifiers, folds them to a digest, fetches
   the records by coordinate, compares the digest with the writer's report, and audits the same
   bytes with no board in the path.
5. **The film shows both ends.** The console is on the left and the two camera views are stacked on
   the right, with the drone above the bridge and an arrow drawn while an exchange is on the air.

## The parts share almost nothing

| Hardware | Role | Architecture | Toolchain |
| --- | --- | --- | --- |
| LiteWing ESP32-S3 | Holds the history and answers by coordinate; runs on its own battery with no host cable | Xtensa LX7 | ESP-IDF |
| ESP32-C6-DevKitC-1 | Moves frames between the host's serial port and the ESP-NOW link; does not read the record | RISC-V RV32IMAC | ESP-IDF |
| Host | Asks for identifiers, folds the digest, fetches records, and audits the bytes with no board in the path | Host | Rust (`ktema-audit`) |

The radio is the path. The drone drives its radio directly, the bridge moves frames without
interpreting them, and the host verifies what it received on its own. The writer, bridge, and host
share no record format to translate between them.

## Scope and technical references

- Covered here: a host reading records from a drone's own flash over an ESP-NOW link bridged by a
  second part, folding the same digest as the writer, and auditing the same bytes with no board in
  the path. The drone runs on its own battery with no cable to the host during the take.
- This take carries no independent radio measurement. There is no spectrum capture and no passive
  sniffer. The console prints the bridge's RSSI from firmware, and the props, board lights, and
  console are firmware outputs, so a skeptic would ask for an independent capture.
- The link is one broadcast ESP-NOW channel on Wi-Fi channel 6 (2437 MHz), with no encryption and
  no multi-peer routing. The bridge is trusted as a transparent link: it moves frames and reports
  link metadata, and it carries no record content of its own.
- This package is the standalone Aether transport MVP, and the permanent Aether layer will restate
  the claim and replace its small protocol.
- The cue and the prop pulses are a visual signal only: the host asks for the cue over the radio,
  the drone checks each prop and counts one to four, and all four hold while the host reads. They
  carry no record and are not part of the claim.
- The XIAO nRF52840 take over IEEE 802.15.4, recorded headless with its console:
  [The record answers over the XIAO radio](/runs/nrf52840-radio/).
- The earlier wired take with a power cut and four parts:
  [The record outlives the chip](https://hub.ktema.systems/record-outlives-part/).
- The transport product: [Aether](https://ktema.systems/aether/).

## Questions

**Does the drone need an operating system or a database?**
The record path needs no filesystem, no index, and no server. The drone application runs on
ESP-IDF, opens the record region directly, and answers by coordinate; the host reads it with no
database or server to restart.

**What does the radio actually carry?**
Frames between the host and the drone. The record stays in the drone's own flash and answers by
coordinate; the bridge moves the frames without reading the record, and the host verifies the bytes
it received against the writer's digest.

**Does the take add a service port?**
The drone answers over the radio it already carries and keeps its history in its own flash. The
bridge is the only board on the host's USB during the take.

**What does the bridge prove?**
That ESP-NOW frames can carry an addressable record session, and that a constrained bridge can move
frames without interpreting the record. It carries frames between the host and the radio; it is
not the engine and does not read the bytes it carries.

**Why is there no wire between the parts?**
A wire would carry the frames and the radio would only be decoration. The drone runs on its own
battery with its USB cable removed, the bridge's serial connection goes to the host, and its radio
goes to the drone.

**Is the radio path protected?**
Not in this MVP. The link is one broadcast ESP-NOW channel on Wi-Fi channel 6, with no encryption
and no multi-peer routing. Authentication and multi-peer transport belong to the permanent Aether
layer.

**What do the turning props mean?**
They are the recording cue: the host asks for a cue over the radio, the drone checks each prop and
counts one to four, then holds all four while the host reads and counts down after it stops. The
pulses carry no record and are not part of the claim.

**Why two cameras?**
The radio leaves no cable to point one camera at. One camera watches the drone, one the bridge, and
each is aligned to the console on its own pair of anchors so the lights, the arrow, and the console
stay on the same exchange.
