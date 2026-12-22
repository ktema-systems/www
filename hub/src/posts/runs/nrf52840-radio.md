---
title: "The record answers over the radio"
description: >-
  A terminal session reading the XIAO nRF52840's own flash over IEEE 802.15.4 through an ESP32-C6
  bridge: the host lists the records, folds the writer's digest, and reports the RSSI span of the
  replies.
ktma:
  id: "mcu-nrf52840_esp32c6-radio"
  kind: "run"
  line: "record-crosses-the-link"
  products: ["Aether", "Ktema"]
  platforms: ["bare-metal"]
  basis: ["reference"]
  command: "python3 aether-mvp/host.py --link ieee802154"
  source: "aether-mvp"
  href: "https://asciinema.org/a/W0G0uqE7yDo2QkMC"
  video: "https://pub-836aff2583c345ec8edfbd9fc6083ef0.r2.dev/demo/run-nrf52840-radio/20261217-172812.mp4"
  poster: "/proofs/nrf52840-radio.png"
  posterAlt: >-
    A terminal replaying the XIAO radio session: the host lists the records, folds the digest,
    reports the exchange count and the RSSI span of the received frames, and ends with
    aether-radio: pass.
---

A machine's history has to be readable over the link it already carries, without opening an
enclosure or adding a service port. This run asks a XIAO nRF52840 for its records over
IEEE 802.15.4, with an ESP32-C6 bridging the host's serial port to the radio.

The XIAO holds the spindle volume in its own flash and answers by coordinate. Its USB-C cable
connects to its battery pack as a power-only lead; the reader image opens no USB, and the host's
only serial connection goes to the ESP32-C6 bridge. The host lists the identifiers, folds them to
`0x1a0dc56456e0d569`, fetches every payload by address, and compares the digest with the writer's
report. The console carries 21 exchanges with RSSI between -77 and -62 dBm, ending with
`aether-radio: pass`.

The RSSI is the bridge firmware's measurement of the received frames. It is console evidence from
the take, and it is not an independent spectrum capture. The link is one peer to one device on a
quiet channel, with no encryption or multi-peer routing. The same property has a radio take with
the ESP32-S3 drone over ESP-NOW: [The record leaves the drone over the air](/record-over-radio/).
