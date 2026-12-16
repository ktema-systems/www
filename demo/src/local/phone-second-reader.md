---
title: "The phone as a second reader"
description: >-
  A phone held beside a bare-metal machine reads a part's raw volume bytes over BLE, opens
  them as a Ktema volume on the phone, and names any record or node that disagrees, with no
  server in the path.
ktma:
  order: 22
  line: "second-reader"
  products: ["Ktema", "Aether", "Kletos"]
  platforms: ["bare-metal", "host"]
  claim: >-
    A phone beside the machine reads the raw volume bytes several bare-metal parts keep over
    BLE, verifies every record on the phone, and names the part that disagrees, with no
    server or upload in the path.
---

## Purpose

To establish that the reader of a record can be the phone in an engineer's hand. The phone stands beside the machine with no cable, debugger, laptop, or server, receives the raw bytes of a part's flash volume over BLE, and opens them with the Ktema engine on the phone. The device serves bytes and does not vouch for them; the phone verifies what those bytes say.

Several parts can hand over their own volumes in turn. The phone places their records on one coordinate axis, marks an interval a node did not record, and names a node whose value disagrees at a coordinate another node carries. The verified summary can be handed to a local agent for the next check. The raw records stay on the phone and the local devices, with no upload to a central system.

## Design

| Component | Proposed location | Role |
|---|---|---|
| Node firmware | `ktema/phone-mvp/node/` | Owns a Ktema volume on flash, maps the region, serves it over BLE GATT, and returns its node id and region length. No JSON, no format translation, no write path in the MVP. |
| Phone verifier | `ktema/phone-mvp/ios/` | Standalone SwiftUI app. CoreBluetooth central, region reassembly, Ktema C ABI bound to the phone, digest and per-record verdicts, multi-node merge. |
| Reference host | `ktema/phone-mvp/host.py` | Scriptable check of the same BLE protocol and the same digest, for preflight and for comparing the phone against a host audit. Uses CoreBluetooth through `bleak` or a small Swift command-line tool if Python BLE is not installed. |
| Agent bridge | `kletos` local stack | Receives the verified summary over the local network and runs a zedhl thread. The MVP uses the existing `actus` HTTP API and `kletos/client` endpoints. |

The first slice can reuse `aether-mvp/peer-c6` for the ESP-IDF project layout and `firmware/litewing` for the ESP32 Ktema C integration and flash partition mapping. The nRF52840 node needs a BLE stack that the current raw-radio `aether-mvp/device-nrf52` does not carry, so the ESP32-C6 and ESP32-S3 nodes come first.

## BLE profile

The profile is temporary, like the Aether MVP radio protocol, and its constants live in one shared source file for firmware, host, and phone. Aether's permanent contract replaces the UUIDs and operations later.

| Item | Value |
|---|---|
| Service UUID | `6b74656d-6100-4000-8000-000000000001` |
| Request characteristic | `6b74656d-6100-4000-8000-000000000002`, write with response |
| Response characteristic | `6b74656d-6100-4000-8000-000000000003`, notify |
| Info characteristic | `6b74656d-6100-4000-8000-000000000004`, read |
| Advertisement | Service UUID and local name `ktema-<node-id>`; the node id is also in `OP_INFO` |
| ATT MTU | Request 247; refuse an operation when the negotiated ATT payload is under 32 bytes |
| Response chunk | At most `min(233, ATT_MTU - 3 - 11)` bytes; the phone reassembles by offset and never assumes a size |
| Concurrency | One request outstanding per connection; the phone connects to one node at a time |

The request frame is 9 bytes, so it fits the default ATT payload of 20 bytes:

| Offset | Size | Field |
|---:|---:|---|
| 0 | 1 | version, `1` |
| 1 | 1 | type, `0x01` |
| 2 | 1 | operation, `0x01` INFO or `0x02` REGION |
| 3 | 4 | offset, little-endian `u32` |
| 7 | 2 | requested length, little-endian `u16` |

The response frame is 11 bytes of header followed by the chunk:

| Offset | Size | Field |
|---:|---:|---|
| 0 | 1 | version, `1` |
| 1 | 1 | type, `0x81` |
| 2 | 1 | status, `0` ok, `1` not found or bad offset, `2` bad request |
| 3 | 4 | total length, little-endian `u32` |
| 7 | 4 | offset, little-endian `u32` |
| 11 | up to negotiated | chunk bytes |

`OP_INFO` returns the node id as UTF-8 and the region length and format version in its chunk: one byte `node_id` length, the node id bytes, four bytes little-endian region length, one byte format version length, and the format version bytes. `OP_REGION` ignores the requested length and returns at most one chunk of the raw volume at the requested offset; the device uses the negotiated ATT payload as the cap. The phone loops from offset zero until it holds `total` bytes, rejects a changed total or an offset it did not ask for, and retries the same offset up to eight times with a two second timeout, as `aether-mvp/host.py` does for the radio MVP.

The region uses a 32-bit offset and total because the spindle volume is 262,144 bytes and the radio MVP's 16-bit fields cannot address it. Nothing is compressed, encoded, reordered, or interpreted in the link layer.

## Phone verifier

The app scans for the service UUID, reads `OP_INFO`, fetches the region, and opens the received bytes as a Ktema volume. One connection at a time keeps the single-threaded C surface simple.

The Ktema artifact for iOS is built from `ktema/crates/capi` as a static library for `aarch64-apple-ios` and the simulator target, with `crates/capi/include/ktema.h` as the header. The Rust iOS targets are installed on the bench; `crates/capi/package.sh` has no iOS class yet, so add one or build the artifact explicitly with `cargo rustc -p ktema-capi --release --target aarch64-apple-ios --crate-type staticlib`. Check `ktma_abi_version() == KTMA_ABI_VERSION` once at startup and refuse a mismatch.

The engine sequence per node:

1. Call `ktma_init` once with an arena of at least `KTMA_MIN_HEAP` and keep the arena alive for the process. All engine calls run on one serial queue.
2. Open the received region with `ktma_open_over_storage` or `ktma_open_over_part`, supplying a `ktma_storage` whose `region` points at the received bytes and whose `write` and `erase` refuse the operation. If opening a clean image calls either callback and fails, add an explicit read-only open entry point to `ktema-capi` with a test, rather than allowing a write into the received copy.
3. Read the record count and the identifiers with `ktma_count`, `ktma_address_each`, or `ktma_search_each`. A time-window question passes `since` and `until` in nanoseconds using the record time the framing carries.
4. For each selected identifier, read `ktma_read_framing`, `ktma_read_payload`, and `ktma_verify`. `KTMA_OK` is intact, `KTMA_ERR_INTEGRITY` is altered and `ktma_last_error` names the recorded and found hashes, and `KTMA_ERR_NOTFOUND` is an absent record.
5. Fold the sorted identifiers with the FNV-1a rule in `aether-mvp/host.py`: offset basis `0xCBF29CE484222325`, prime `0x100000001B3`, each identifier's UTF-8 bytes followed by one `0xFF` byte. Show the digest beside the record count.
6. Close the handle with `ktma_close` after extracting the framing, payload hash, and verdict into Swift values.

For several nodes the app keeps a map from coordinate to each node's verdict and framing. A coordinate present on one node and absent from another is `MISSING` for the node that lacks it. A coordinate present on two nodes with different framing or payload hash is `MISMATCH`, named with the nodes. A record that fails `ktma_verify` is `ALTERED` with the node, coordinate, and both hashes. The merged timeline sorts by `written_at`; nothing is merged by array order.

The screen is an audit table rather than a dashboard: node id, region length, record count, digest, window, and one row per record with `intact`, `altered`, `missing`, or `mismatch`. A detail row shows the coordinate, node, and hash pair when a verdict fails.

## Local agent handoff

The phone builds a summary made only of verified facts and sends it to a local `kletos` stack on the same network. The existing client contract in `kletos/client` uses `actus` endpoints such as `/v1/threads` and `/v1/chat/async`; the standalone MVP app can call the same couple of endpoints or reuse the `kletos/client` crate through the Tauri bridge. iOS does not spawn a zedhl binary, so zedhl runs on the nearby host in the MVP. An in-process runtime is a later path and keeps the same summary.

The summary carries no payload bytes and no model-authored integrity claim:

```json
{
  "claim": "phone-second-reader",
  "nodes": [
    { "id": "node-a", "records": 6, "digest": "0x1a0dc56456e0d569", "intact": 6, "altered": 0 }
  ],
  "window": { "since_ns": 0, "until_ns": 7200000000000 },
  "disagreements": [
    { "coordinate": "<id>", "reason": "value_mismatch", "nodes": ["node-a", "node-b"] }
  ],
  "missing": [
    { "coordinate": "<id>", "nodes": ["node-b"], "present_on": ["node-a"] }
  ]
}
```

The agent reads that object and names the next check, such as rereading one node's segment or inspecting a sensor path. The integrity verdict comes from `ktma_verify` on the phone; zedhl explains the verified facts and does not judge the hashes.

## Implementation slices

1. Single node over BLE. Build one ESP32-C6 or ESP32-S3 firmware with NimBLE GATT, the Ktema volume mapped from flash, and the INFO and REGION operations. Build the iOS verifier with CoreBluetooth and `ktema-capi`. Check the spindle volume on the phone: six records, digest `0x1a0dc56456e0d569`, every record intact, matching `ktema-audit` on the same 262,144 bytes.
2. Second node. Add a second ESP32 node with its own records and overlapping or disjoint time intervals. The phone lists both nodes, merges their timelines, and marks an interval that one node did not record. The nRF52840 joins after a BLE stack is added to its firmware.
3. Tamper control. Swap two payloads or flip a payload byte in one node's volume before the take. The phone reports `ALTERED` at that coordinate and names the node; a sum over the set can stay unchanged, as in the `1,050,365` control. Restoring the original bytes returns every verdict to intact.
4. Power cut. Cut one node's power between writes, restore it, and read it again beside the others. The phone reads the same records and digest and marks only the interval the cut left unwritten. A cut inside a write is covered by the cut-record demonstrations, not this one.
5. Local agent. Start the local `kletos` stack, send the summary, and show the agent's next step. Confirm the run makes no request to a public address and the summary contains no payload bytes.

## Procedure

1. Prepare each node with a known Ktema volume, a unique node id, and a host audit digest for the same bytes.
2. On the phone, scan for the service, connect to each node in turn, read INFO, fetch REGION, and show the host-matching digest and record count.
3. Ask a time window on the phone and show the record list and per-record verdicts. Compare them with the host audit.
4. Read a node again after its volume is modified at one coordinate. Show the altered verdict, the coordinate, and the node.
5. Hand the summary to the local agent and show the next check it returns.
6. Cut one node's power between writes, restore it, and read it again. Show the same records and digest, and the missing interval where the node did not land a record.

## Preconditions

- At least one ESP32-C6 or ESP32-S3 node and an iPhone; a second node for the multi-node screen. The nRF52840 is optional until its BLE stack is added.
- ESP-IDF with NimBLE available for the node, and the Ktema C library for the node's target from `crates/capi` or the existing `firmware/litewing` component.
- Xcode and the Rust targets `aarch64-apple-ios` and `aarch64-apple-ios-sim` for the phone build.
- A Ktema volume small enough to transfer in the recorded take; the six-record spindle volume is the first target. If its 262,144 bytes run long over BLE, either use a smaller two-segment volume that holds the same records or add a segment-range operation after the first take. Raw bytes stay on the link.
- A local `kletos` stack with `actus` and a zedhl binary for the agent step, reachable over the local network only.
- Open GATT on a bench. The MVP has no pairing, encryption, or authentication; it does not ship to an untrusted radio environment.

## Deliverable

A recorded take with the phone beside at least two nodes: it reads each node's raw region over BLE, shows the digest and per-record verdicts that match a host audit, merges the nodes on one coordinate axis, names a node after a swapped payload, and reads the same records after a power cut. A second part shows the local agent's next step, with no network path to a central server.

## Verification

A host audit of the same recorded volume bytes agrees with the phone on record count, digest, and every per-record verdict. The swapped-payload control is rejected on the phone with the coordinate and node named. The multi-node screen names the node that lacks a coordinate and the node whose value differs. The power-cut read reports the same digest as the writer. In the agent step, the summary equals the phone's verified output and contains no payload bytes, and the run leaves no connection to a public address.
