---
title: "Four chips, one cut"
description: "A power cut by hand, six records in a chip's own flash, and four parts that share nothing but the bytes. What the take measured, and what had to be ruled out first."
date: 2026-12-12
poster: "/figures/four-chips-one-cut.svg"
posterAlt: "A peak of 1,472 bytes of working memory to read 256 KiB of records, drawn against a 64 KiB arena."
---

<figure>
  <img
    src="https://hub.ktema.systems/proofs/record-outlives-part.jpg"
    alt="Four boards on a bench, each under its own light: a NUCLEO-F767ZI, an ESP32-C6, an ESP32-S3 on a battery, and an iCESugar-Pro." />
  <figcaption>THE FOUR PARTS BEFORE THE TAKE. ONE HUB FEEDS ALL OF THEM, AND ITS SWITCH IS THE CUT.</figcaption>
</figure>

The claim is one sentence. What one part wrote is still there after its power is gone, at the same address, and parts that share nothing with the writer read the same bytes.

A sentence is easy. A take is what turns it into a measurement, and a measurement is only as good as the things it rules out.

## What would make the sentence false

Four hazards stand between the sentence and a claim anyone can check. Each one has an answer in the take, and the answers are not the same kind of thing.

| What would make it false | What the take does instead |
|---|---|
| The part only reset | The supply is removed by hand, and the part reports a power-on reset |
| The readers run the same code as the writer | The readers run none of it, and a fourth part has no processor core at all |
| The host parsed and re-encoded the bytes | The host copies the region out over SWD and interprets nothing |
| One part proves only its own medium | Four parts read the same bytes, with four erase units and four load paths |

The last one is the reason there are four parts and not one. Agreement across parts that share an instruction set proves that a copy agrees with itself. Agreement across an Arm core, a RISC-V core, an Xtensa core, and a die that cannot run the engine is agreement about the bytes.

## A cut is not a reset

On this bench the host cannot switch VBUS. Cutting a hub port with `uhubctl` asserts the reset line instead: the part reboots, the rail stays up, and it reports `PINRSTF`. To a reader, a record held in flash and a record the previous boot kept in power look the same. A take that accepted a reset would prove the wrong thing and look identical on the console.

So the switch is turned by hand, on a spoken cue, and the check is the part's own reset cause. `RCC_CSR` bit 27 is `PORRSTF`, set when the supply went away. The take clears the flags before the cut and requires `PORRSTF` after it. This take set both `PORRSTF` and `PINRSTF`, which is why the check asks for the power bit rather than for the absence of a reset line. The instrument's report is not the measurement. The register is.

Three links are watched at that moment: the writer and both readers leave the host's bus, and the take fails if any of them stays, because a part that stays is on another hub. The ECP5 shares the switch, so it lost the same supply; the take does not watch its link.

<figure>
  <svg viewBox="0 0 680 300" role="img" aria-labelledby="fig-cut">
    <title id="fig-cut">Four parts on one switched hub, before and after the switch is turned off by hand</title>
    <text x="0" y="14" class="fig-label">ON ONE SWITCHED HUB</text>
    <text x="672" y="14" class="fig-label" text-anchor="end">BY HAND, ON A SPOKEN CUE</text>
    <text x="430" y="36" class="fig-label" text-anchor="middle">POWER OFF</text>
    <line x1="430" y1="44" x2="430" y2="238" class="fig-dash" />
    <text x="0" y="56" class="fig-name">NUCLEO-F767ZI</text>
    <text x="0" y="72" class="fig-note">writes, then reads back</text>
    <line x1="212" y1="60" x2="424" y2="60" class="fig-link" />
    <line x1="436" y1="60" x2="660" y2="60" class="fig-link" />
    <circle cx="448" cy="60" r="3" class="fig-dot" />
    <text x="460" y="52" class="fig-card-note">came back from a power-on reset</text>
    <text x="0" y="106" class="fig-name">ESP32-C6</text>
    <text x="0" y="122" class="fig-note">reads the same bytes</text>
    <line x1="212" y1="110" x2="424" y2="110" class="fig-link" />
    <line x1="436" y1="110" x2="660" y2="110" class="fig-link" />
    <text x="0" y="156" class="fig-name">ESP32-S3</text>
    <text x="0" y="172" class="fig-note">reads the same bytes</text>
    <line x1="212" y1="160" x2="424" y2="160" class="fig-link" />
    <line x1="424" y1="160" x2="436" y2="160" class="fig-dash" />
    <line x1="436" y1="160" x2="660" y2="160" class="fig-link" />
    <text x="446" y="152" class="fig-card-note">on its own battery</text>
    <text x="0" y="206" class="fig-name">iCESugar-Pro</text>
    <text x="0" y="222" class="fig-note">recomputes the values</text>
    <line x1="212" y1="210" x2="424" y2="210" class="fig-link" />
    <line x1="436" y1="210" x2="660" y2="210" class="fig-link" />
    <text x="212" y="262" class="fig-card-note">three links the host watches leave the bus at the cut</text>
    <text x="212" y="280" class="fig-card-note">the fourth board is on the same switch, so it lost the same supply</text>
  </svg>
  <figcaption>THE FOUR PARTS ON ONE SWITCHED HUB. THE HOST IS NOT ON THE HUB; IT WATCHES IT.</figcaption>
</figure>

## Four parts, four kinds of nothing in common

| | NUCLEO-F767ZI | ESP32-C6 | ESP32-S3 | iCESugar-Pro |
|---|---|---|---|---|
| Core | Cortex-M7 | RISC-V RV32IMAC | Xtensa LX7 | none |
| Toolchain | thumbv7em Rust | riscv32imac Rust | esp-rs Xtensa | yosys, nextpnr |
| Erase unit | 128 KB | 4 KB | 4 KB | configuration memory |
| Load path | SWD | UART bootloader | UART bootloader | SPI configuration |
| Role | writes and reads | reads the bytes | reads the bytes | recomputes the values |

The ECP5 is the part that makes the agreement mean something. It has no core, so it cannot run the engine, and a match cannot be the same code running a second time. The host divides; the ECP5 multiplies by a reciprocal. The two implementations share the identifiers and nothing else.

## The numbers

The writer is a NUCLEO-F767ZI, an Arm core with no operating system. The record is 262,144 bytes of its own flash, two 128 KB sectors at `0x080c0000`. It writes six records, asks the volume a question over a time range, and reports a digest.

```text
step 15  query 0..7200 s origin *: 5 records, expected 5, PASS
records 6
digest 0x1a0dc56456e0d569
footprint: live 0 bytes, peak 10800 bytes of 65536
```

The query returns five because the sixth record arrives after it, with the checkpoint at step 17. No index is built to answer it: the volume is addressed by the coordinates its records were written at.

The switch goes off, and the boot that follows reads the same six records.

```text
kept from earlier boots: 6
records 6
digest 0x1a0dc56456e0d569
footprint: live 0 bytes, peak 1472 bytes of 65536
```

The same boot on the ESP32-C6 reports the same digest, and the ESP32-S3 does too, in a 32 KiB arena instead of 64 KiB. The working memory is the part of the footprint that matters, because the record lives in flash and the engine lives in RAM.

<figure>
  <svg viewBox="0 0 680 190" role="img" aria-labelledby="fig-memory">
    <title id="fig-memory">Working memory peaks against the arena each boot had</title>
    <text x="0" y="14" class="fig-label">WORKING MEMORY</text>
    <text x="672" y="14" class="fig-label" text-anchor="end">64 KiB ARENA</text>
    <text x="170" y="36" class="fig-label">0</text>
    <text x="290" y="36" class="fig-label" text-anchor="middle">16 KiB</text>
    <text x="410" y="36" class="fig-label" text-anchor="middle">32 KiB</text>
    <text x="530" y="36" class="fig-label" text-anchor="middle">48 KiB</text>
    <text x="650" y="36" class="fig-label" text-anchor="end">64 KiB</text>
    <text x="0" y="66" class="fig-name">writing</text>
    <rect x="170" y="52" width="480" height="18" class="fig-card" />
    <rect x="170" y="52" width="79" height="18" class="fig-bar" />
    <text x="257" y="65" class="fig-card-title">10,800 bytes</text>
    <text x="0" y="126" class="fig-name">reading</text>
    <rect x="170" y="112" width="480" height="18" class="fig-card" />
    <rect x="170" y="112" width="11" height="18" class="fig-bar" />
    <text x="189" y="125" class="fig-card-title">1,472 bytes</text>
    <line x1="410" y1="88" x2="410" y2="144" class="fig-dash" />
    <text x="418" y="158" class="fig-card-note">the S3 reads in a 32 KiB arena; the others in 64 KiB</text>
    <text x="170" y="180" class="fig-card-note">the record is 256 KiB of flash, not memory</text>
  </svg>
  <figcaption>THE ENGINE'S PEAK AGAINST THE ARENA EACH BOOT HANDED IT. THE READING BOOT FITS IN 1,472 BYTES, ABOUT 2 PERCENT OF 64 KiB.</figcaption>
</figure>

## The sum that stays the same

The last check is not about storage. The ECP5 is handed the identifiers of the six records as two files. The second file has two packs exchanged, so every line keeps its own value and the sum over the set is unchanged. Both totals are 1,050,365. The ECP5 answers 1 for the writer's file and 0 for the exchanged one.

A checksum would accept both, because the sum is the same. What the address buys is a value at each coordinate rather than a total over the set. A checksum verifies the volume; the address verifies each coordinate.

## What the take does not show

The readers do not pull the bytes off the writer's flash. The host reads the region out over SWD and loads a copy into each reader, which is why the take says the readers read a copy rather than the original.

The ESP32-S3 runs from its own battery. Its console link dies with the hub, so the film shows its lights during the cut and its reading boot afterwards; the take does not record its console across the cut.

One take is one take. It says nothing about wear, and nothing about a torn write on the part. The byte-by-byte cut sweep is a separate run on the host, and the previous post is about it.

The host is part of the chain. On another package in this tree the host's file-system path failed while the serial path worked, with no byte of the failure on the board. A take has to name the path that carried the bytes, because the path is where the evidence can break.

## Where to look

The take is the record on the corpus hub: [The record does not need the chip that wrote it](https://hub.ktema.systems/record-outlives-part/)

The durability contract under a different instrument, one byte at a time: [Every cut in the last record](/every-cut-in-the-last-record/)

The record is the state, and the part that holds it can be replaced.
