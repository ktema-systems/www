---
title: "End-to-end proof survives the air link"
description: >-
  A split-screen recording: console on the left, two camera views stacked on the right. A
  battery-powered drone answers a host from its own flash over ESP-NOW, a second part forwards
  frames without reading the record, and the host verifies the bytes by coordinate.
ktma:
  id: "mcu-litewing_esp32c6-radio"
  line: "record-crosses-the-link"
  order: -1
  kind: "video"
  products: ["Aether", "Ktema"]
  platforms: ["bare-metal"]
  surfaces: ["abi"]
  shows: >-
    Field history stays on the device and is read and verified over the radio it already carries,
    with no enclosure to open, no service port, no filesystem, index, database, or server.
  evidence: >-
    One take: the drone runs on battery, ESP32-C6 bridges ESP-NOW frames without reading the
    record, and the host folds the writer's digest and audits the same bytes by coordinate.
  source: "https://pub-836aff2583c345ec8edfbd9fc6083ef0.r2.dev/demo/mcu-litewing_esp32c6-radio/20261217-162442-v2.mp4"
  poster: "/proofs/record-over-radio.jpg"
  posterAlt: >-
    Two photographs side by side: the LiteWing ESP32-S3 drone on the left and the ESP32-C6 on the
    right, with an arrow between them marking the exchange.
  facts:
    - label: "History"
      value: "the drone's own flash, answered by coordinate on battery with no cable to the host"
    - label: "Path"
      value: "drone flash to host over ESP-NOW, with no filesystem, index, database, or server"
    - label: "Bridge"
      value: "ESP32-C6 moves frames between host serial and the radio without reading the record"
    - label: "Check"
      value: "host reads the same records by coordinate, folds the writer's digest, and audits the bytes with no board in the path"
    - label: "Link"
      value: "ESP-NOW on Wi-Fi channel 6 (2437 MHz), one broadcast channel"
---

## What the demo shows

An operator reaches a field machine over the radio it already carries. The history stays in the
drone's own flash at addresses computed from its coordinates, a second part forwards frames
without reading them, and the host verifies the received bytes. No enclosure is opened, no service
port is added, and no database, filesystem, or server sits in the path.

A wire would carry the frames and leave the radio as decoration. The drone runs on battery with
its USB cable removed, the bridge's serial connection goes to the host, and its radio goes to the
drone.

What it gives you:

- Read the machine where it stands, from its own flash.
- Keep history on the machine; the bridge does not become the place the record is defined.
- Verify on the host by coordinate, with no board in the path.
- Nothing to mount, repair, or restart.

## What happens in the demo

1. The drone keeps records in its flash, runs on battery, and answers by coordinate. Its USB
   cable is removed; the bridge is the only board on the host's USB.
2. The host sends a cue over the radio. The drone answers, checks each prop alone at the slowest
   speed that turns it, counts one to four, holds all four while the host reads, and counts down
   when it stops. The pulses are a camera cue and carry no record.
3. The ESP32-C6 bridge connects the host's serial port to ESP-NOW and moves one frame at a time.
   It does not read the record.
4. The host asks for the identifiers, folds them into a digest, fetches the records by coordinate,
   compares the digest with the writer's report, and audits the same bytes with no board in the
   path.
5. The film shows both ends: console on the left, two camera views stacked on the right, drone
   above bridge, with an arrow drawn while an exchange is on the air. One camera watches the
   drone, one the bridge; each is aligned to the console on its own pair of anchors.

## The parts share almost nothing

| Hardware | Role | Architecture | Toolchain |
| --- | --- | --- | --- |
| LiteWing ESP32-S3 | Holds the history and answers by coordinate; runs on battery with no host cable | Xtensa LX7 | ESP-IDF |
| ESP32-C6-DevKitC-1 | Moves frames between host serial and ESP-NOW; does not read the record | RISC-V RV32IMAC | ESP-IDF |
| Host | Asks for identifiers, folds the digest, fetches records, audits the bytes with no board in the path | Host | Rust (`ktema-audit`) |

The drone drives its radio directly, the bridge moves frames without interpreting them, and the
host verifies what it received on its own. The writer, bridge, and host share no record format to
translate between them.

## Scope and limits

- Covered here: a host reading records from the drone's flash over an ESP-NOW link bridged by a
  second part, folding the same digest as the writer, and auditing the same bytes with no board in
  the path. The drone runs on battery with no cable to the host during the take.
- The take includes no independent radio measurement: no spectrum capture and no passive sniffer.
  The console prints the bridge's RSSI from firmware, and the props, board lights, and console
  are firmware outputs.
- The link is one broadcast ESP-NOW channel on Wi-Fi channel 6 (2437 MHz), with no encryption and
  no multi-peer routing. The bridge is a transparent link: it moves frames, reports link
  metadata, and carries no record content of its own.
- The prop pulses are a recording cue only.
- Related takes: [the XIAO nRF52840 over IEEE 802.15.4](/runs/nrf52840-radio/) and [the wired take
  with a power cut](https://hub.ktema.systems/record-outlives-part/). The transport product:
  [Aether](https://ktema.systems/aether/).

## Questions

**Does the drone need an operating system or a database?**
No filesystem, index, database, or server is in the path. The drone application runs on ESP-IDF,
opens its record region directly, and answers by coordinate; the host reads it with no service to
restart.

**What does the radio carry?**
Frames between host and drone. The record stays in the drone's flash and answers by coordinate;
the bridge forwards without reading, and the host verifies against the writer's digest.

**What does the bridge prove?**
That ESP-NOW frames can carry an addressable record session, and that a constrained bridge can
move frames without interpreting the record.

**Does the take add a service port?**
No. The drone answers over the radio it already carries and keeps its history in flash. The
bridge is the only board on the host's USB during the take.

**Why is there no wire between the parts?**
A wire would carry the frames and make the radio decoration. The drone runs on battery with its
USB cable removed, the bridge's serial connection goes to the host, and its radio goes to the
drone.

**Is the radio path protected?**
Not in this take. The link is one broadcast ESP-NOW channel on Wi-Fi channel 6, with no encryption
and no multi-peer routing. Authentication and multi-peer transport are not covered here.

**What do the turning props mean?**
They are the recording cue: the host asks over the radio, the drone checks each prop and counts
one to four, then holds all four while the host reads and counts down after it stops. The pulses
carry no record.

**Why two cameras?**
The radio leaves no cable to point one camera at. One camera watches the drone, one the bridge,
and each is aligned to the console on its own pair of anchors so the lights, arrow, and console
stay on the same exchange.
