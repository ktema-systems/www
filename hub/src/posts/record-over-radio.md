---
title: "The record leaves the board over the air"
description: >-
  A split-screen recording with a console on the left and two boards on camera at the right: a
  unit answers over the air through a frame bridge, and the host verifies the returned bytes.
ktma:
  id: "mcu-nrf52840_esp32c6-radio"
  line: "record-crosses-the-link"
  order: -1
  kind: "video"
  products: ["Aether", "Ktema"]
  platforms: ["bare-metal"]
  shows: >-
    Even when a unit is sealed inside a machine in the field, a reader can pull its operational
    history over the radio it already carries and verify every record on the spot, with no
    enclosure to open, no service port to add, and no database to recover.
  evidence: >-
    One take: the unit answers a host over its radio, a constrained part bridges the link
    without reading the record, and the host folds the writer's digest and audits the same
    bytes with no board in the path.
  source: "https://pub-836aff2583c345ec8edfbd9fc6083ef0.r2.dev/demo/mcu-nrf52840_esp32c6-radio/20261216-001320.mp4"
  poster: "/proofs/record-over-radio.jpg"
  posterAlt: >-
    Two board photographs side by side: the XIAO nRF52840 on the left and the ESP32-C6 on the
    right, with an arrow between them marking the exchange.
  facts:
    - label: "The path"
      value: "the unit's own flash to a host over the radio the product already carries"
    - label: "No layers in the path"
      value: "no operating system, filesystem, index, or server to mount, repair, or restart"
    - label: "The bridge"
      value: "a constrained part moves frames between the host and the radio without reading the record"
    - label: "The check"
      value: "the host reads the same records and folds the same digest as the writer, then audits the same bytes with no board in the path"
    - label: "The link"
      value: "IEEE 802.15.4, one peer to one device on a quiet channel"
---

## What happens in the demo

One take on a unit, a bridge, and a host, with a radio link in place of the wire.

1. **The unit holds its history.** The unit keeps its records in its own flash, runs no operating
   system, and answers by coordinate.
2. **The radio carries the question.** A constrained bridge connects the host's serial port to the
   unit's radio and moves one frame at a time. It does not read the record.
3. **The host asks and checks.** The host asks for the identifiers, folds them to a digest, fetches
   the records by coordinate, compares the digest with the writer's report, and audits the same
   bytes with no board in the path.
4. **The film shows both ends.** The console is on the left and the two camera views on the right,
   with an arrow drawn while an exchange is on the air.

## The two sides share almost nothing

| Hardware | Role | Architecture | Toolchain |
| --- | --- | --- | --- |
| XIAO nRF52840 | Holds the history and answers by coordinate; no operating system, no USB in the reader | Arm Cortex-M4F | thumbv7em Rust |
| ESP32-C6-DevKitC-1 | Moves frames between the host's serial port and the radio; does not read the record | RISC-V RV32IMAC | ESP-IDF |
| Host | Asks for identifiers, folds the digest, fetches records, and audits the bytes with no board in the path | Host | Rust (`ktema-audit`) |

The radio is the path rather than a higher stack: the unit drives its radio directly, the bridge
moves frames without interpreting them, and the host verifies what it received on its own.

## Scope and technical references

- Covered here: a host reading records from a unit's own flash over an IEEE 802.15.4 link bridged
  by a second part, folding the same digest as the writer, and auditing the same bytes with no board
  in the path.
- This take carries no independent radio measurement. There is no spectrum capture, no passive
  802.15.4 sniffer, and no supply that rules out data on the unit's cable. The console output and
  the board lights are firmware outputs, so a skeptic would ask for one of those.
- The link has no MAC acknowledgment, encryption, or multi-peer routing. It is one peer to one unit
  on a quiet channel. The bridge is trusted as a transparent link: it moves frames and reports no
  record content of its own.
- The unit is a reader in this take: the records are staged in its flash, and the write path is
  outside what this take tests. This package is the standalone Aether transport MVP, and the
  permanent Aether layer will restate the claim and replace its small protocol.
- The earlier wired take with a power cut and four parts:
  [The record outlives the chip](https://hub.ktema.systems/record-outlives-part/).
- The transport product: [Aether](https://ktema.systems/aether/).

## Questions

**Does the unit need an operating system or a database?**
No. The unit runs no operating system and its reader application opens no USB. Its history is
addressed by coordinates in the record, so the host reads it with no filesystem, no index, and no
server to restart.

**What does the bridge prove?**
That a constrained radio frame can carry an addressable record session, and that a bridge can move
frames without interpreting the record. It carries frames between the host and the radio; it is not
the engine and does not read the bytes it carries.

**Why is there no wire between the parts?**
A wire would carry the frames and the radio would only be decoration. The bridge's serial connection
goes to the host and its radio goes to the unit, with no direct data wire between them.

**Is the radio path protected?**
Not in this MVP. The link has no encryption, no MAC acknowledgment, and no multi-peer routing. It is
one peer to one unit on a quiet channel. Authentication and multi-peer transport belong to the
permanent Aether layer.

**Does the unit write the records in this take?**
No. This take records the read path. The unit's records are staged in its flash, and the write path
is tested separately.

**Why two cameras?**
The radio leaves no cable to point one camera at. One camera watches the unit, one the bridge, and
each is aligned to the console on its own pair of anchors so the lights, the arrow, and the console
stay on the same exchange.
