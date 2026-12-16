---
title: "A record over the air"
description: "Six records held in a chip's own flash answer a host over an IEEE 802.15.4 link bridged by a second part. What the radio take measured, what carries the claim, and what it leaves out."
date: 2026-12-16
---

The record can leave the board without a wire between the parts. A XIAO nRF52840 keeps the spindle volume in its own flash and answers requests from it over IEEE 802.15.4. An ESP32-C6 bridges the host's serial port to that radio link. The host lists the six identifiers, folds their digest, fetches every payload by address, and then opens the same bytes with no board in the path.

The take is on the hub: [The record leaves the board over the air](https://hub.ktema.systems/record-over-radio/).

## What runs

| Part | Role | Link |
|---|---|---|
| XIAO nRF52840 | Sender: holds the 256 KB volume at `0x70000`, runs no operating system, opens no USB | IEEE 802.15.4 channel 15, address `0x0001` |
| ESP32-C6-DevKitC-1 | Receiver and bridge: moves frames between UART0 and the radio, does not read the record | UART0 at 115200 to the host, address `0x0002` |
| Host | Lists identifiers, checks the digest, fetches payloads, audits the image | USB serial to the C6 |

The radio configuration is the PHY rather than a higher stack. The nRF52840 drives its RADIO peripheral directly in 802.15.4 mode at 250 kbit/s, channel 15 at 2425 MHz, PAN `0xCAFE`, with the hardware CRC16. The C6 uses the ESP-IDF `esp_ieee802154` driver on the same channel and PAN. The Aether payload starts with a version and a type; a request carries the operation, an offset, and for a fetch the sixty-character identifier, and a response carries a status, the total length, the offset, and the next chunk.

Nine bytes of the 125-byte PSDU carry the MAC header, leaving 116 bytes for an Aether payload. Seven bytes of a response carry its header, leaving 109 bytes for data. The listing is 365 bytes and arrives in four radio chunks. The six payloads take 119, 612, 70, 6, 119, and 449 bytes in two, six, one, one, two, and five chunks. The host folds the identifiers to `0x1a0dc56456e0d569` and compares it with the writer's digest.

The take is filmed with two cameras because the link leaves no cable to point one at. The upper inset is the sender, the lower inset the receiver. The arrow between them is drawn while an exchange is on the air, upward for a request and downward for a reply, measured from the XIAO camera's LED phases. The console carries the listing, the digest, the six record reads, and the audit of the same 262,144 bytes with no board in the path.

## Why the claim stands on the path

The argument is structural rather than spectral. The XIAO application opens no USB, the two boards share no data wire, and the host has a serial port to the C6 and none to the XIAO. The C6 moves frames; it does not parse the record. The only route from the volume in the XIAO's flash to the host is the C6's UART and the 802.15.4 link. The console output and the board lights are the record of that route, and the digest and the six decoded payloads are what the host got through it.

## What the take does not show

The take carries no independent radio measurement. There is no spectrum capture, no passive 802.15.4 sniffer, and no supply that rules out data on the XIAO's cable. A skeptic who distrusts the firmware would ask for one of those, because the lights and console lines are driven by the firmware that also drives the radio.

The link has no MAC acknowledgment, encryption, or multi-peer routing. It is one peer to one device on a quiet channel. The C6 is trusted as a transparent bridge: it moves the frames, and the take shows that it reports no record content of its own. The device is a reader in this take; the nRF52840 write path is not part of it. The implementation is the standalone Aether MVP, and it lives under `aether-mvp/` until the permanent Aether contract replaces its small protocol.

## Where to look

The take and its table of numbers: [The record leaves the board over the air](https://hub.ktema.systems/record-over-radio/)

The earlier take on a cut power rail and four parts: [The record outlives the chip](https://hub.ktema.systems/record-outlives-part/)

The transport product: [Aether](https://ktema.systems/aether/)
