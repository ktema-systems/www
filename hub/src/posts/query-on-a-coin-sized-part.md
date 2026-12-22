---
title: "Spatiotemporal queries from a nail-sized chip"
description: >-
  A split-screen recording with the console on the left and two insets on the right: a nail-sized
  part with no operating system or database answers a spatiotemporal box from its own flash over
  the ABI, while SQLite on a Raspberry Pi 5 answers the same box from the same live records in the
  lower inset, with a comparison strip along the bottom.
ktma:
  id: "mcu-nrf52840-spatiotemporal"
  line: "cost-stays-flat"
  order: -2
  kind: "video"
  products: ["Ktema"]
  platforms: ["bare-metal", "host"]
  shows: >-
    A field machine answers a window of time and place from its own flash, with no operating
    system, database, index, or filesystem to maintain, and returns the same records as SQLite
    while its working memory stays fixed as the history fills and retires.
  evidence: >-
    One take: the part writes a history that wraps its ring, answers the box over the C ABI, and
    the host verifies the same bytes; SQLite 3.40.1 on a Raspberry Pi 5 returns the same records.
  source: "https://pub-836aff2583c345ec8edfbd9fc6083ef0.r2.dev/demo/mcu-nrf52840-spatiotemporal/20261222-010703-v3.mp4"
  poster: "/proofs/query-on-a-coin-sized-part.jpg"
  posterAlt: >-
    A XIAO nRF52840 on a dark bench lit by a green LED, with its USB cable extending to the left.
  facts:
    - label: "Answer on the part"
      value: "a spatiotemporal box answered from its own flash over the C ABI, with no OS, database, filesystem, or index"
    - label: "Working memory"
      value: "4.4 KiB peak while the history fills and the ring retires old records"
    - label: "Fixed region"
      value: "484 KiB per part, with old records retired in place"
    - label: "Same result"
      value: "same count, fold, first, and last identifiers as SQLite 3.40.1 on a Raspberry Pi 5"
    - label: "Dimension cost"
      value: "one layout answers 1,048,575 axis shapes; a 64 KiB index per shape would be 64 GiB per part"
    - label: "Query latency"
      value: "106.7 ms on the part against 245 us for SQLite on a Raspberry Pi 5"
---

## When the record has to answer where it sits

A machine in the field records where it was and what it did. The operator who needs that history
later should get an answer without mounting a filesystem, opening a database, or bringing the
medium to a workstation. This take answers that on a nail-sized part: the part holds its history
in its own flash, retires old records in place, and answers a time-and-place query over the C ABI.
A host verifies the same bytes, and SQLite on a Raspberry Pi 5 returns the same records.

What stays fixed is the point. Working memory is 4.4 KiB, the region is 484 KiB, and one layout
answers every combination of time and place without an index for the query shape.

## What your system gets

- **Answer where the machine stands:** the record comes from the medium that wrote it, with no
  enclosure to open and no service port to add.
- **A bounded history:** the ring retires old records in place while working memory stays fixed.
- **One layout for every window:** time and place are coordinate axes, so any combination works
  without a per-shape index.
- **The same answer as SQLite:** count, fold, and first and last identifiers match on the same
  live records.
- **A flat per-part cost:** one firmware image and one layout serve every part as the fleet grows.

## What happens in the demo

One take with the console on the left and two insets on the right: the part on its USB cable
above, the Raspberry Pi 5 SQLite console below, and a comparison strip along the bottom.

1. **Open the region.** The part prints its geometry and working-memory high-water; there is no
   filesystem or database under the record.
2. **Write a small history and query it.** Records answer a time-and-place box directly from flash.
3. **Fill and retire.** The ring wraps, the live window holds 842 records, 16 are retired, and the
   working-memory peak stays at 4.4 KiB.
4. **Query the live window.** A retired point is absent and the newest point is present.
5. **Verify on the host.** The host dumps the region and re-answers the box; count, fold, first,
   and last identifiers match.
6. **Compare with SQLite.** SQLite 3.40.1 on a Raspberry Pi 5 returns the same records from the
   same live data.

## Bare metal against an OS and SQLite

| Hardware | Role | Architecture | Toolchain |
| --- | --- | --- | --- |
| XIAO nRF52840 | Holds the history and answers the box from flash | Arm Cortex-M4F, no OS | Rust shell and C app over `ktema.h` |
| Raspberry Pi 5 | Runs the SQLite comparison over the same live records | Arm Cortex-A76, 4 cores, Linux | Python and SQLite |
| Host | Writes the history, dumps the region, and verifies the same bytes | Host | `ktema-audit` |

The two sides share the record identifiers and the query box. The part carries no operating system,
database, filesystem, index, or host process; the Raspberry Pi 5 carries all of them.

## The measured footprint, in numbers

The working-memory peak stays at 4.4 KiB while the history fills and the ring retires old
records; the fixed region is 484 KiB.

<figure class="case-chart">
<svg viewBox="0 0 740 360" role="img" aria-label="Footprint per part against the number of coordinate axes in the query shape. The first SQLite point is the measured 64 KiB index; the dashed line above one axis is an arithmetic projection over 2 to 20 axes, reaching 64 GiB at twenty axes. The Ktema part stays at a 484 KiB fixed region and a 4.4 KiB working-memory peak.">
<title>Per-shape indexes against one fixed layout</title>
<desc>SQLite index footprint if it kept one measured 64 KiB index per non-empty axis shape, against the Ktema part fixed 484 KiB region and 4.4 KiB working-memory peak.</desc>
<line x1="64" y1="304.0" x2="490" y2="304.0" style="stroke: var(--line)"/>
<text x="54" y="308.0" text-anchor="end" style="fill: var(--fg-3); font: 12px ui-monospace, monospace">4 KiB</text>
<line x1="64" y1="260.7" x2="490" y2="260.7" style="stroke: var(--line)"/>
<text x="54" y="264.7" text-anchor="end" style="fill: var(--fg-3); font: 12px ui-monospace, monospace">64 KiB</text>
<line x1="64" y1="217.3" x2="490" y2="217.3" style="stroke: var(--line)"/>
<text x="54" y="221.3" text-anchor="end" style="fill: var(--fg-3); font: 12px ui-monospace, monospace">1 MiB</text>
<line x1="64" y1="174.0" x2="490" y2="174.0" style="stroke: var(--line)"/>
<text x="54" y="178.0" text-anchor="end" style="fill: var(--fg-3); font: 12px ui-monospace, monospace">16 MiB</text>
<line x1="64" y1="130.7" x2="490" y2="130.7" style="stroke: var(--line)"/>
<text x="54" y="134.7" text-anchor="end" style="fill: var(--fg-3); font: 12px ui-monospace, monospace">256 MiB</text>
<line x1="64" y1="87.3" x2="490" y2="87.3" style="stroke: var(--line)"/>
<text x="54" y="91.3" text-anchor="end" style="fill: var(--fg-3); font: 12px ui-monospace, monospace">4 GiB</text>
<line x1="64" y1="44.0" x2="490" y2="44.0" style="stroke: var(--line)"/>
<text x="54" y="48.0" text-anchor="end" style="fill: var(--fg-3); font: 12px ui-monospace, monospace">64 GiB</text>
<line x1="64.0" y1="304" x2="64.0" y2="309" style="stroke: var(--line-2)"/>
<text x="64.0" y="325" text-anchor="middle" style="fill: var(--fg-3); font: 12px ui-monospace, monospace">1</text>
<line x1="131.3" y1="304" x2="131.3" y2="309" style="stroke: var(--line-2)"/>
<text x="131.3" y="325" text-anchor="middle" style="fill: var(--fg-3); font: 12px ui-monospace, monospace">4</text>
<line x1="220.9" y1="304" x2="220.9" y2="309" style="stroke: var(--line-2)"/>
<text x="220.9" y="325" text-anchor="middle" style="fill: var(--fg-3); font: 12px ui-monospace, monospace">8</text>
<line x1="310.6" y1="304" x2="310.6" y2="309" style="stroke: var(--line-2)"/>
<text x="310.6" y="325" text-anchor="middle" style="fill: var(--fg-3); font: 12px ui-monospace, monospace">12</text>
<line x1="400.3" y1="304" x2="400.3" y2="309" style="stroke: var(--line-2)"/>
<text x="400.3" y="325" text-anchor="middle" style="fill: var(--fg-3); font: 12px ui-monospace, monospace">16</text>
<line x1="490.0" y1="304" x2="490.0" y2="309" style="stroke: var(--line-2)"/>
<text x="490.0" y="325" text-anchor="middle" style="fill: var(--fg-3); font: 12px ui-monospace, monospace">20</text>
<line x1="64" y1="40" x2="64" y2="304" style="stroke: var(--line-2)"/>
<line x1="64" y1="304" x2="490" y2="304" style="stroke: var(--line-2)"/>
<polyline points="64.0,260.7 86.4,243.5 108.8,230.3 131.3,218.3 153.7,207.0 176.1,195.9 198.5,185.0 220.9,174.1 243.4,163.2 265.8,152.3 288.2,141.5 310.6,130.7 333.1,119.8 355.5,109.0 377.9,98.2 400.3,87.3 422.7,76.5 445.2,65.7 467.6,54.8 490.0,44.0" fill="none" style="stroke: var(--accent)" stroke-width="2.25" stroke-dasharray="5 4"/>
<circle cx="64.0" cy="260.7" r="3.5" style="fill: var(--accent)"/>
<circle cx="131.3" cy="218.3" r="3" style="fill: var(--bg-2); stroke: var(--accent)" stroke-width="2"/>
<circle cx="490.0" cy="44.0" r="3" style="fill: var(--accent)"/>
<line x1="64" y1="229.0" x2="490" y2="229.0" style="stroke: var(--fg-2)" stroke-width="2" stroke-dasharray="6 5"/>
<line x1="64" y1="302.5" x2="490" y2="302.5" style="stroke: var(--fg-2)" stroke-width="2" stroke-dasharray="4 4"/>
<text x="482" y="221.0" text-anchor="end" style="fill: var(--fg-2); font: 12px ui-sans-serif, sans-serif">Ktema fixed region 484 KiB</text>
<text x="482" y="294.5" text-anchor="end" style="fill: var(--fg-2); font: 12px ui-sans-serif, sans-serif">Ktema working memory peak 4.4 KiB</text>
<line x1="131.3" y1="218.3" x2="150" y2="244" style="stroke: var(--fg-3)" stroke-width="1" stroke-dasharray="2 3"/>
<text x="154" y="252" style="fill: var(--fg-3); font: 11px ui-sans-serif, sans-serif">4 axes: 960 KiB &gt; 484 KiB region</text>
<text x="72" y="282" style="fill: var(--fg-3); font: 11px ui-sans-serif, sans-serif">measured 64 KiB index at 1 shape</text>
<text x="64" y="22" style="fill: var(--fg-3); font: 12px ui-sans-serif, sans-serif">Bytes per part (log scale)</text>
<text x="277.0" y="346" text-anchor="middle" style="fill: var(--fg-3); font: 12px ui-sans-serif, sans-serif">Coordinate axes in the query shape (20 axes = 1,048,575 shapes)</text>
<text x="252" y="58.0" style="fill: var(--accent); font: 12px ui-sans-serif, sans-serif">SQLite, one 64 KiB index per shape</text>
<line x1="510" y1="40" x2="510" y2="304" style="stroke: var(--line)"/>
<text x="522" y="48" style="fill: var(--fg-3); font: 11px ui-monospace, monospace; letter-spacing: .08em">AT 20 AXES</text>
<text x="522" y="80" style="fill: var(--fg); font: 12px ui-monospace, monospace">1,048,575</text>
<text x="522" y="99" style="fill: var(--fg-3); font: 12px ui-sans-serif, sans-serif">non-empty query shapes</text>
<text x="522" y="130" style="fill: var(--fg-3); font: 12px ui-monospace, monospace; letter-spacing: .08em">SQLITE INDEX SET</text>
<text x="522" y="162" style="fill: var(--accent); font: 12px ui-monospace, monospace">64 GiB</text>
<text x="522" y="181" style="fill: var(--fg-3); font: 12px ui-sans-serif, sans-serif">per part, one index per shape</text>
<text x="522" y="212" style="fill: var(--fg-3); font: 11px ui-monospace, monospace; letter-spacing: .08em">KTEMA LAYOUT</text>
<text x="522" y="240" style="fill: var(--fg); font: 12px ui-monospace, monospace">484 KiB region</text>
<text x="522" y="262" style="fill: var(--fg); font: 12px ui-monospace, monospace">4.4 KiB peak</text>
<text x="522" y="281" style="fill: var(--fg-3); font: 12px ui-sans-serif, sans-serif">one layout, no per-shape index</text>
<text x="522" y="313" style="fill: var(--accent-2); font: 12px ui-monospace, monospace">about 138,700×</text>
<text x="522" y="331" style="fill: var(--fg-3); font: 12px ui-sans-serif, sans-serif">all-shapes upper bound vs 484 KiB</text>
</svg>
<figcaption>The first dot is the measured 64 KiB index; the dashed line is the arithmetic projection over 2^k - 1 shapes from 2 to 20 axes. The Ktema part keeps one 484 KiB region and a 4.4 KiB working-memory peak while the history fills and retires old records. A real schema builds only the indexes its queries need.</figcaption>
</figure>

| Measure | Part | SQLite on Raspberry Pi 5 |
| --- | ---: | ---: |
| Working memory | 4.4 KiB peak | 251 KiB engine high-water |
| Storage and index | 484 KiB fixed region | 168 KiB database, 64 KiB index |
| Same box, 210 hits | 106.7 ms | 245 us |
| Query shapes | 1,048,575 in one layout | 64 KiB index per shape |

A time range is one of the 20 axes. A relational schema builds only the indexes its queries need,
so 64 GiB for all shapes is the upper bound over the shape surface. As history accumulates and
the ring retires old records, the part stays at 4.4 KiB of working memory and 484 KiB of region.
Per-part cost is constant across a fleet; multiplying it by N is linear arithmetic outside the
measurement.

## Scope and technical references

- Covered here: one part with its own flash region, a ring that retires old records, a
  spatiotemporal box over the C ABI, a host verification over the dumped bytes, and SQLite on a
  Raspberry Pi 5 over the same live records.
- The 106.7 ms figure measures the on-device query and audit path, separate from control-loop
  timing. The part is slower than SQLite in raw query time; the value is the fixed footprint, the
  absent stack, and the dimension surface. All figures come from this one recorded take.
- The path is USB serial with no radio, encryption, or multi-peer route; no power meter is
  attached. The SQLite comparison is one measured run over the same live records.
- Related takes: [The record answers over the XIAO radio](/runs/nrf52840-radio/), [The record
  outlives the chip](/record-outlives-part/), and [The record crosses the link over the
  air](/record-over-radio/).

## Questions

**Does the part need an operating system or a database?**
No. The firmware opens its flash region directly, keeps the ring there, and answers the box through
the C ABI. There is no filesystem, index, database server, or host process under the record.

**How does the part fit history that keeps growing?**
It does not. The region is fixed at 484 KiB and the ring retires old records in place, so the live
window moves while the working-memory peak stays at 4.4 KiB.

**Is the chip faster than SQLite?**
SQLite on the Raspberry Pi 5 answers in 245 us and the part takes 106.7 ms. The take shows the same
answer from a fixed kilobyte working set with no stack to maintain.

**What does one coordinate layout save?**
The 20 axes give 1,048,575 non-empty query shapes. One layout answers all of them without a
per-shape index; a relational schema that kept a 64 KiB index for every shape would hold 64 GiB
per part.

**What does the host verify?**
The host reads the dumped region with no board in the path, re-answers the same box, and compares
the count, fold, and first and last identifiers with the part's report.
