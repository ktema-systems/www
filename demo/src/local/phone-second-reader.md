---
title: "The phone as a second reader"
description: >-
  A phone held beside a bare-metal machine reads its records over BLE, recomputes every address
  on the phone, and merges the records of several parts into one timeline, with no server in the
  path.
ktma:
  order: 22
  line: "second-reader"
  products: ["Ktema", "Aether", "Kletos"]
  platforms: ["bare-metal", "host"]
  claim: >-
    A phone beside the machine reads the records several bare-metal parts keep over BLE,
    verifies every coordinate on the phone, and names the part that disagrees, with no server
    or upload in the path.
---

## Purpose

To establish that the reader of a record can be the phone in an engineer's hand: it stands beside the machine with no cable, debugger, laptop, or server, reads the raw record over BLE, and recomputes each address and value on the phone. Multiple parts can hand over their own records in turn, so the phone places them on one coordinate axis and names a part that disagrees. The verified summary can be handed to a local agent for the next check, with the records staying on the phone and no upload to a central system.

## Procedure

1. Keep a Ktema volume in the flash of an ESP32-C6, ESP32-S3, or nRF52840 node and expose one BLE GATT service that lists identifiers and serves the raw bytes of a requested time range in explicit chunks. The MVP can restate the existing Aether request and chunking over GATT; the permanent Aether layer replaces that small protocol later.
2. On an iPhone, a CoreBluetooth app connects to one node, reassembles the chunks, and passes only the bytes to a local verifier linked from the Ktema core. The verifier computes each address from its coordinates and shows the digest and the verdict for every coordinate.
3. Repeat the read with two or more nodes whose records cover the same interval or the same coordinates. The phone merges them on the coordinate axis, marks a missing interval, and names any node whose value differs.
4. Swap two payloads in one node's volume and read it again. A sum over the set stays unchanged; the per-coordinate check on the phone names the swapped coordinates and the node that carries them.
5. Hand the verified summary to a local agent session, through the existing client or a nearby host running zedhl, and show the next check it proposes. The records and the summary remain on the devices; no central server receives them.
6. Cut one node's power between writes, bring it back, and read it beside the others. The phone reads the same records at the same addresses and marks only the interval the cut left unwritten.

## Preconditions

- At least two parts with BLE and a flash volume, and a phone that can run the reader app; the ports on the bench are ESP32-C6, ESP32-S3, and nRF52840.
- A Ktema core the phone can link: a static C ABI library or the same engine compiled for iOS, checked against the engine's reference vectors.
- A BLE profile both firmware and phone read: a versioned listing, read by range, and a chunk boundary with offset and retry, on the MVP protocol until Aether defines the permanent one.
- An agent runtime reachable locally from the phone. iOS does not spawn a server binary, so the runtime runs in-process or on a nearby host the phone reaches over the local network, with no central upload.

## Deliverable

A recorded take with the phone beside at least two nodes: it reads their records over BLE, shows the digest and per-coordinate verdicts, marks the node that disagrees after a swapped payload, and reads the same records after a power cut. A second part shows the local agent's next step, with no network path to a central server.

## Verification

A host audit of the same recorded volume bytes agrees with the phone's digest and per-coordinate verdicts, and the swapped-payload control is rejected on the phone with the node and coordinate named.
