---
title: "The record outlives the chip"
description: >-
  A recording of four boards on one bench: after the power is cut by hand and restored, other
  microcontrollers and a coreless FPGA read and verify the same raw bytes, with no state rebuilt
  and no format converted.
ktma:
  id: "mcu_fpga-nucleof767_esp32c6_esp32s3_icesugarpro-record"
  line: "medium-survives-the-cut"
  order: 0
  kind: "video"
  products: ["Ktema"]
  platforms: ["bare-metal", "fpga"]
  basis: ["reference", "gate"]
  shows: >-
    Even if a machine loses power or dies in the field, its operational history stays readable and
    verifiable on other hardware, with no database to recover, no index to rebuild, and no format
    translation.
  evidence: "One take: the hub switch turned off by hand; the same bytes read by Arm, RISC-V, and Xtensa cores, and the identifiers recomputed by a coreless FPGA."
  source: "https://pub-836aff2583c345ec8edfbd9fc6083ef0.r2.dev/demo/mcu_fpga-nucleof767_esp32c6_esp32s3_icesugarpro-record/20261213-210658.mp4"
  poster: "/proofs/record-outlives-part.jpg"
  posterAlt: >-
    Four boards on a dark bench, all lit before the switch is turned off: the NUCLEO-F767ZI at the
    lower left under green and orange LEDs, the ESP32-C6 above it, the ESP32-S3 at the top and the
    iCESugar-Pro at the lower right, with a breadboard and a black cable between them.
  facts:
    - label: "What survives"
      value: "every record written before the cut, readable immediately after cold boot"
    - label: "The cut"
      value: "hub switch turned off by hand; the part's reset cause reports a power-on reset"
    - label: "Links lost at the cut"
      value: "3 of 3 the host watched, each leaving its bus; the FPGA is on the same switch"
    - label: "The agreement"
      value: "same addresses, bytes, and digest (0x1a0dc56456e0d569) on Arm, RISC-V, and Xtensa"
    - label: "Independent verifier"
      value: "coreless ECP5-25F FPGA runs none of the engine and recomputes the value behind every identifier"
    - label: "Tamper detection"
      value: "catches a swapped pair whose total is unchanged (1,050,365): 1 for the writer's file, 0 for the swapped one"
    - label: "Working memory"
      value: "10,800 bytes peak while writing, 1,472 bytes on each reading boot"
    - label: "Query without index"
      value: "0 to 7,200 s time range answered from the stored addresses"
    - label: "The medium"
      value: "262,144 bytes at 0x080c0000, two 128 KB sectors of the F7's first bank"
    - label: "Carrier"
      value: "the region read out over SWD and handed to the two readers unchanged; the identifiers to the FPGA"
---

## What happens in the demo

One take on four parts with different cores, toolchains, and media: an Arm core, a RISC-V core, an
Xtensa core, and an FPGA with no core.

1. **Record and query on Arm (NUCLEO-F767ZI).** The part writes its records into its own flash, in
   a 262,144-byte region at 0x080c0000, with no operating system. Its boot reads them back by
   address and answers a time-range query from 0 to 7,200 s with no index.
2. **Hand the bytes to other architectures.** The host reads the region out over SWD without
   interpreting it, and loads the bytes into an ESP32-C6 (RISC-V) and a battery-powered ESP32-S3
   (Xtensa) in turn. Each reader is emptied and filled before its boot, so it can only have read
   what this take wrote. The record identifiers go to an ECP5-25F on an iCESugar-Pro, an FPGA with
   no processor core that runs none of the engine.
3. **Cut the power by hand.** The hub switch goes off. The host watches the writer and both readers
   leave the bus, 3 of 3 watched links. The S3 holds its own power and light on battery while its
   link dies; the FPGA is on the same switch and powers off, though its link is not watched.
4. **Cold boot, same answer.** When power returns, the writer's own reset cause reports a power-on
   reset. It boots and reads the same records at the same addresses. The writer and both readers
   report the same digest, 0x1a0dc56456e0d569, and the FPGA's logic computes the same value behind
   each identifier.
5. **The swapped-pair control.** The FPGA is handed the identifiers as two files. In the second file
   two packs are swapped, so every line keeps its own value and both files total 1,050,365. The FPGA
   answers 1 for the writer's file and 0 for the swapped one; a sum over the values accepts both.

## The four parts share almost nothing

| Hardware | Role | Architecture | Toolchain |
| --- | --- | --- | --- |
| NUCLEO-F767ZI | Writer and cold-boot reader | Arm Cortex-M7, no OS | thumbv7em Rust |
| ESP32-C6 | Second reader | RISC-V RV32IMAC | riscv32imac Rust |
| ESP32-S3 | Third reader, on its own battery | Xtensa LX7 | esp-rs Xtensa |
| iCESugar-Pro | Independent verifier | ECP5-25F FPGA, no core | yosys, nextpnr |

The three cores run the same engine source built by three toolchains. The FPGA runs none of it: the
host divides, the FPGA multiplies by a reciprocal, and the record identifiers are the only input
shared with the host.

## Scope and technical references

- Covered here: a cut between writes. Every record already written keeps its address and its value
  through a real supply loss, and four parts agree on it. The take does not cut inside a write.
- A cut inside an in-flight write, one byte at a time, is tested separately in
  [Every cut in the last record](https://blog.ktema.systems/every-cut-in-the-last-record/).
- The full bench report covers the memory address (0x080c0000), the reset register (RCC_CSR), the
  SWD transfer, and the synced logs: [Four chips, one cut](https://blog.ktema.systems/four-chips-one-cut/).

## Questions

**Does flash not already keep data without power?**
Flash keeps the bytes it has already programmed. It does not keep a filesystem or an index
consistent through a sudden cut. Ktema removes both layers, so the record is usable as soon as
power returns.

**Why four parts instead of one?**
One part reading its own bytes shows the medium held up. Agreement across Arm, RISC-V, and Xtensa,
plus a coreless FPGA that runs none of the engine, shows the record is portable across hardware that
shares no instruction set.

**Is Ktema's software running inside the FPGA?**
No. The ECP5 has no processor core and runs none of the engine. It is handed the identifiers and
recomputes the value behind each one, which makes it an independent reader of the set.
