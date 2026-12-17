---
title: Running is easy. Answering afterward is hard.
description: "What Ktema Systems builds, explained through one run: the request, the execution, the bounds, the record, the transport, and the check."
date: 2026-12-08
---

A robot arm picks up a part on a bench. An autonomous agent pushes a configuration to production. An engineer approves a release. Starting the action takes milliseconds; the hard part arrives later, when someone asks what was supposed to happen, what actually ran, and who approved it.

At Ktema Systems, the whole company fits in one line: **every autonomous act, answerable.**

One run shows how.

## The questions a run leaves behind

Every autonomous run leaves evidence scattered across text logs, policy traces, chat threads, and video feeds. To audit it, someone stitches those fragments together by hand, and the answer depends on who did the stitching.

<figure>
  <svg viewBox="0 0 760 288" role="img" aria-labelledby="fig-fragments">
    <title id="fig-fragments">The same run kept as scattered fragments on the left and as the questions of one run meeting at one address on the right</title>
    <text x="16" y="20" class="fig-label">TODAY</text>
    <text x="376" y="20" class="fig-label">ONE PLACE</text>
    <line x1="340" y1="6" x2="340" y2="282" class="fig-divider" />
    <rect x="16" y="40" width="132" height="44" rx="2" class="fig-card" />
    <text x="28" y="59" class="fig-card-title">log.txt</text>
    <text x="28" y="74" class="fig-card-note">local drive</text>
    <rect x="168" y="88" width="148" height="44" rx="2" class="fig-card" />
    <text x="180" y="107" class="fig-card-title">policy trace</text>
    <text x="180" y="122" class="fig-card-note">cloud dashboard</text>
    <rect x="16" y="136" width="140" height="44" rx="2" class="fig-card" />
    <text x="28" y="155" class="fig-card-title">chat thread</text>
    <text x="28" y="170" class="fig-card-note">who approved it</text>
    <rect x="168" y="184" width="128" height="44" rx="2" class="fig-card" />
    <text x="180" y="203" class="fig-card-title">video feed</text>
    <text x="180" y="218" class="fig-card-note">SD card</text>
    <path d="M148 84 C 200 84, 240 180, 246 232" class="fig-dash" />
    <path d="M242 132 C 242 180, 250 205, 252 232" class="fig-dash" />
    <path d="M156 158 C 200 158, 230 210, 245 238" class="fig-dash" />
    <path d="M200 228 C 214 232, 234 238, 243 241" class="fig-dash" />
    <circle cx="252" cy="244" r="11" class="fig-question-ring" />
    <text x="252" y="249" class="fig-question" text-anchor="middle">?</text>
    <text x="252" y="276" class="fig-label" text-anchor="middle">one question</text>
    <line x1="552" y1="154" x2="576" y2="60" class="fig-link" />
    <line x1="524" y1="92" x2="552" y2="154" class="fig-link" />
    <line x1="552" y1="154" x2="576" y2="124" class="fig-link" />
    <line x1="524" y1="156" x2="552" y2="154" class="fig-link" />
    <line x1="552" y1="154" x2="576" y2="188" class="fig-link" />
    <line x1="524" y1="220" x2="552" y2="154" class="fig-link" />
    <line x1="552" y1="154" x2="576" y2="252" class="fig-link" />
    <circle cx="552" cy="154" r="12" class="fig-record" />
    <circle cx="552" cy="154" r="3.5" class="fig-dot" />
    <text x="584" y="64" class="fig-card-title">request to action</text>
    <text x="520" y="96" class="fig-card-title" text-anchor="end">what allowed it</text>
    <text x="584" y="128" class="fig-card-title">what was asked and ran</text>
    <text x="520" y="160" class="fig-card-title" text-anchor="end">is it real</text>
    <text x="584" y="192" class="fig-card-title">who controlled</text>
    <text x="520" y="224" class="fig-card-title" text-anchor="end">who stepped in</text>
    <text x="584" y="256" class="fig-card-title">where to read</text>
  </svg>
  <figcaption>The same evidence, in two shapes: fragments scattered across tools on the left, and a few of the questions a run leaves behind meeting at one address on the right.</figcaption>
</figure>

## Mapping the layers

One address answers the questions a run leaves behind, and the stack assigns each to a layer. The table adds Aether, the transport link between the record and its reader.

| What it answers | The layer | The product |
| --- | --- | --- |
| How did the request become an action? | Execution | [Kletos](https://ktema.systems/kletos) |
| What allowed it to happen? | Judgment | [Krisis](https://ktema.systems/krisis) |
| What was asked, and what actually ran? | Record | [Ktema](https://ktema.systems/ktema) |
| How did the record reach the reader? | Transport | [Aether](https://ktema.systems/aether) |
| Is the result real? | Assurance | [Dokime](https://ktema.systems/dokime) |
| Who was in control? | Security | [Kleis](https://ktema.systems/kleis) |
| How did a human step in? | Continuity | [Telos](https://ktema.systems/telos) |
| Where do you read all of it? | Operation | [Delta](https://ktema.systems/delta) |

Ktema and Aether are the core; the other layers are optional modules. The record engine, record transport, and the check have working surfaces today; the surrounding layers are at earlier stages.

## Anatomy of a single run

<figure>
  <svg viewBox="0 0 680 580" role="img" aria-labelledby="fig-run">
    <title id="fig-run">One run as concentric shells: the Ktema record at the centre, Aether as the sphere around it, Kleis as the key gate, and Krisis as the governance shell that cannot be skipped when set</title>
    <defs>
      <marker id="run-arrow" viewBox="0 0 6 6" refX="5" refY="3" markerWidth="6" markerHeight="6" orient="auto">
        <path d="M0 0 L6 3 L0 6 Z" class="fig-arrowhead" />
      </marker>
      <marker id="run-arrow-read" viewBox="0 0 6 6" refX="5" refY="3" markerWidth="6" markerHeight="6" orient="auto">
        <path d="M0 0 L6 3 L0 6 Z" class="fig-arrowhead-read" />
      </marker>
    </defs>
    <text x="16" y="24" class="fig-label">OUTER ACTORS</text>
    <text x="340" y="24" class="fig-label" text-anchor="middle">CONCENTRIC LAYERS</text>
    <circle cx="340" cy="280" r="150" fill="none" style="stroke: var(--accent); stroke-opacity: 0.35; stroke-dasharray: 2 6" />
    <circle cx="340" cy="280" r="118" fill="none" class="fig-link-read" opacity="0.55" />
    <circle cx="340" cy="280" r="84" class="fig-core" />
    <circle cx="279" cy="306" r="0.7" class="fig-dot" opacity="0.7" />
    <circle cx="352" cy="327" r="1.2" class="fig-dot" opacity="0.3" />
    <circle cx="355" cy="338" r="1.1" class="fig-dot" opacity="0.3" />
    <circle cx="410" cy="259" r="0.9" class="fig-dot" opacity="0.3" />
    <circle cx="288" cy="322" r="1.1" class="fig-dot" opacity="0.7" />
    <circle cx="309" cy="325" r="1.2" class="fig-dot" opacity="0.3" />
    <circle cx="358" cy="330" r="1.2" class="fig-dot" opacity="0.7" />
    <circle cx="285" cy="335" r="1.3" class="fig-dot" opacity="0.7" />
    <circle cx="303" cy="342" r="0.6" class="fig-dot" opacity="0.3" />
    <circle cx="411" cy="248" r="1.2" class="fig-dot" opacity="0.7" />
    <circle cx="419" cy="265" r="1.2" class="fig-dot" opacity="0.3" />
    <circle cx="314" cy="323" r="0.7" class="fig-dot" opacity="0.3" />
    <circle cx="266" cy="246" r="1.2" class="fig-dot" opacity="0.3" />
    <circle cx="392" cy="294" r="0.7" class="fig-dot" opacity="0.7" />
    <circle cx="288" cy="322" r="1.3" class="fig-dot" opacity="0.7" />
    <circle cx="271" cy="285" r="1.2" class="fig-dot" opacity="0.7" />
    <circle cx="335" cy="352" r="0.7" class="fig-dot" opacity="0.7" />
    <circle cx="280" cy="288" r="0.8" class="fig-dot" opacity="0.7" />
    <circle cx="381" cy="348" r="1.3" class="fig-dot" opacity="0.3" />
    <circle cx="394" cy="299" r="0.9" class="fig-dot" opacity="0.3" />
    <circle cx="383" cy="308" r="1.0" class="fig-dot" opacity="0.7" />
    <circle cx="377" cy="312" r="1.0" class="fig-dot" opacity="0.7" />
    <circle cx="309" cy="337" r="1.0" class="fig-dot" opacity="0.7" />
    <circle cx="399" cy="332" r="0.8" class="fig-dot" opacity="0.7" />
    <circle cx="405" cy="240" r="1.2" class="fig-dot" opacity="0.3" />
    <circle cx="352" cy="358" r="0.9" class="fig-dot" opacity="0.7" />
    <circle cx="352" cy="348" r="1.0" class="fig-dot" opacity="0.7" />
    <circle cx="292" cy="293" r="0.9" class="fig-dot" opacity="0.7" />
    <circle cx="277" cy="318" r="0.9" class="fig-dot" opacity="0.3" />
    <circle cx="403" cy="292" r="0.9" class="fig-dot" opacity="0.7" />
    <circle cx="411" cy="320" r="1.4" class="fig-dot" opacity="0.7" />
    <circle cx="290" cy="325" r="1.2" class="fig-dot" opacity="0.3" />
    <circle cx="311" cy="340" r="1.2" class="fig-dot" opacity="0.3" />
    <circle cx="417" cy="264" r="1.0" class="fig-dot" opacity="0.3" />
    <circle cx="302" cy="317" r="1.3" class="fig-dot" opacity="0.7" />
    <circle cx="261" cy="253" r="0.7" class="fig-dot" opacity="0.7" />
    <circle cx="270" cy="283" r="0.6" class="fig-dot" opacity="0.3" />
    <circle cx="319" cy="347" r="1.0" class="fig-dot" opacity="0.3" />
    <circle cx="325" cy="341" r="0.8" class="fig-dot" opacity="0.7" />
    <circle cx="297" cy="303" r="1.4" class="fig-dot" opacity="0.3" />
    <circle cx="293" cy="308" r="1.0" class="fig-dot" opacity="0.7" />
    <circle cx="410" cy="305" r="0.6" class="fig-dot" opacity="0.3" />
    <circle cx="415" cy="279" r="0.7" class="fig-dot" opacity="0.7" />
    <circle cx="367" cy="324" r="1.2" class="fig-dot" opacity="0.3" />
    <circle cx="298" cy="327" r="1.4" class="fig-dot" opacity="0.7" />
    <circle cx="389" cy="322" r="0.6" class="fig-dot" opacity="0.3" />
    <circle cx="291" cy="264" r="1.1" class="fig-dot" opacity="0.7" />
    <circle cx="291" cy="326" r="1.0" class="fig-dot" opacity="0.7" />
    <circle cx="408" cy="312" r="0.7" class="fig-dot" opacity="0.7" />
    <circle cx="381" cy="344" r="1.2" class="fig-dot" opacity="0.7" />
    <circle cx="383" cy="300" r="1.0" class="fig-dot" opacity="0.7" />
    <circle cx="407" cy="271" r="1.2" class="fig-dot" opacity="0.7" />
    <circle cx="300" cy="340" r="1.3" class="fig-dot" opacity="0.7" />
    <circle cx="388" cy="301" r="1.0" class="fig-dot" opacity="0.7" />
    <circle cx="388" cy="296" r="1.1" class="fig-dot" opacity="0.3" />
    <circle cx="368" cy="332" r="0.8" class="fig-dot" opacity="0.3" />
    <text x="340" y="216" class="fig-name" text-anchor="middle">Aether</text>
    <text x="340" y="231" class="fig-layer" text-anchor="middle">TRANSPORT</text>
    <circle cx="340" cy="280" r="44" class="fig-record" style="fill: var(--bg-2)" />
    <text x="340" y="270" class="fig-name" text-anchor="middle">Ktema</text>
    <text x="340" y="285" class="fig-layer" text-anchor="middle">RECORD</text>
    <text x="340" y="303" class="fig-card-note" text-anchor="middle">one address</text>
    <rect x="12" y="54" width="176" height="156" rx="2" class="fig-card" />
    <text x="26" y="80" class="fig-name">Kletos</text>
    <text x="174" y="80" class="fig-layer" text-anchor="end">EXECUTION</text>
    <text x="26" y="102" class="fig-note">intent becomes action</text>
    <line x1="26" y1="116" x2="174" y2="116" class="fig-divider" />
    <text x="26" y="140" class="fig-card-title">Delta</text>
    <text x="174" y="140" class="fig-layer" text-anchor="end">OPERATION</text>
    <text x="26" y="156" class="fig-card-note">observes and steers</text>
    <text x="26" y="180" class="fig-card-title">Telos</text>
    <text x="174" y="180" class="fig-layer" text-anchor="end">CONTINUITY</text>
    <text x="26" y="196" class="fig-card-note">continues the run</text>
    <rect x="492" y="360" width="176" height="96" rx="2" class="fig-card" />
    <text x="506" y="386" class="fig-name">Dokime</text>
    <text x="654" y="386" class="fig-layer" text-anchor="end">ASSURANCE</text>
    <text x="506" y="410" class="fig-note">checks runs on its own</text>
    <text x="506" y="428" class="fig-note">verifies at the address</text>
    <line x1="188.0" y1="144.4" x2="307.0" y2="254.0" class="fig-link" marker-end="url(#run-arrow)" />
    <line x1="311.4" y1="249.3" x2="188.0" y2="135.6" class="fig-link-read" marker-end="url(#run-arrow-read)" />
    <line x1="492.0" y1="403.8" x2="374.1" y2="304.5" class="fig-link" marker-end="url(#run-arrow)" />
    <line x1="370.0" y1="309.4" x2="492.0" y2="412.2" class="fig-link-read" marker-end="url(#run-arrow-read)" />
    <line x1="447" y1="174" x2="490" y2="136" class="fig-dash" />
    <circle cx="447" cy="174" r="2" class="fig-dot" />
    <text x="498" y="104" class="fig-name">Krisis</text>
    <text x="498" y="120" class="fig-layer">JUDGMENT</text>
    <text x="498" y="140" class="fig-note">when set, bounds</text>
    <text x="498" y="156" class="fig-note">cannot be skipped</text>
    <line x1="257" y1="363" x2="192" y2="456" class="fig-dash" />
    <circle cx="257" cy="363" r="2" class="fig-dot" />
    <text x="16" y="470" class="fig-name">Kleis</text>
    <text x="16" y="486" class="fig-layer">SECURITY</text>
    <text x="16" y="506" class="fig-note">the key opens the record</text>
    <line x1="16" y1="534" x2="664" y2="534" class="fig-divider" />
    <text x="16" y="556" class="fig-label">WHEN SET, KRISIS AND KLEIS CANNOT BE SKIPPED</text>
    <line x1="400" y1="552" x2="424" y2="552" class="fig-link" marker-end="url(#run-arrow)" />
    <text x="430" y="556" class="fig-label">WRITES</text>
    <line x1="520" y1="552" x2="544" y2="552" class="fig-link-read" marker-end="url(#run-arrow-read)" />
    <text x="550" y="556" class="fig-label">READS</text>
  </svg>
  <figcaption>Ktema is the record at the centre and Aether is the sphere around it. Kleis is the key gate into the record and Krisis is the governance shell: when a deployment sets them, neither can be skipped. Kletos runs outside with Delta and Telos, and Dokime verifies the result at the address. This is an approximate conceptual diagram, not a design specification; the exact boundaries and their order vary by deployment.</figcaption>
</figure>

Every module meets the same record. A request becomes an action only after the bounds are fixed: what the action may do, what it may spend, and who may authorize it. Those limits are written down before anything moves, so the record keeps why an action was allowed, held, or refused as well as what it produced.

The record is written where the event happened, at an address computed from its own fields, with no filesystem or index to rebuild. The history keeps what was asked, what ran, what allowed it, and who was in control, so the run resolves at one address rather than in a search through a log. A log and its index grow with the volume; this record layer keeps the oldest read as cheap as the newest, and working memory flat as the volume grows. The write path has its own budget. Because the address is derived and the bytes carry their own check, an independent reader can recompute the record's hash and verify its signature at that address. The verification is exercised on real hardware across degraded media and injected faults. A record can also leave the machine over a physical link with its address and payload intact, so the reader does not need the writer to stay alive, the cable to stay attached, or the original software to be trusted.

Authority is anchored to a hardware key presented at the machine, a cryptographic seal over the record, and the machine's own account of which key was present and when, so a copy cannot pass as the original. When a machine fails, another can continue the active run from the same record with its context, bounds, and history intact. Later, an operator can replay the sequence, compare it with a baseline, and see each decision beside the action it governed. The result is one history that holds from request to outcome and survives the machine that produced it.

## What one address prints

One command, one address, and the run comes back. The file is the 64 KiB flash image the run wrote. The reader opens it, hashes what it finds, and asks the address of the failed inspection. No server, no index, no export.

```text
$ ktema-audit spindle.img 0000683u22nr1kv85l1la27387o61y0u84bh2j75th1qy4mi1mv8gb4qy7az \
    --profile qc-disposition.toml
[MEDIUM]  image spindle.img (65536 bytes)
[ASK]     0000683u22nr1kv85l1la27387o61y0u84bh2j75th1qy4mi1mv8gb4qy7az
[FIELD]   comparator = le
[FIELD]   kind = inspection
[FIELD]   limit = 40.010
[FIELD]   measurement = 40.012
[FIELD]   operator = OP-17
[FIELD]   station = CMM-01
[FIELD]   unit = SN-0001
[FIELD]   verdict = fail
[ORIGIN]  line/a/cmm
[CREATOR] device-scenario
[TIME]    2023-11-14T22:13:20Z
[INTEGRITY] intact
[CONTRACT] qc-disposition/0.1 inspection
           limit states no unit, and the contract assumes mm
           measurement states no unit, and the contract assumes mm
[HINT]    none
[INTENT]  none
[INTENTS] 1
[INTENT]  rework-bore
          concluded by quality/a, at 00105l17
          result bore-2 [intact]:
            [FIELD] comparator = le
            [FIELD] kind = inspection
            [FIELD] limit = 40.010
            [FIELD] measurement = 40.006
            [FIELD] operator = OP-17
            [FIELD] station = CMM-01
            [FIELD] unit = SN-0001
            [FIELD] verdict = pass
          [CONTRACT] qc-disposition/0.1 inspection
                     limit states no unit, and the contract assumes mm
                     measurement states no unit, and the contract assumes mm
[ATTEST]  ed25519 4e0509b8 "inspection-result"
          target and content match, signature verified
          the contract binds OP-17 to 4e0509b8, which is the signing key
```

This is one run from one plant. The same address form holds for a robot, a release, or a dose: the fields change, the questions do not.

Read the block against the questions above.

* `[FIELD]` is what was asked and what ran: one bore, one measurement, one limit, one verdict, one operator.
* `[ORIGIN]`, `[CREATOR]`, and `[TIME]` place it: the station, the writing process, the second.
* `[INTEGRITY]` is the reader hashing the payload and comparing it with the hash the record states, so bytes and claim agree without trusting either.
* `[CONTRACT]` is the plant's rulebook applied: required fields, units, and whether the verdict follows from the measurement and the limit. The reader refuses to assume a unit; whether a record must state one is the plant's decision in the same file.
* `[INTENT]` is a human response: quality opened a disposition on the failure and the recheck closed it. Neither record overwrote the other.
* `[ATTEST]` is authority: the signature checked against the key the plant bound to the operator who signed.

Every line comes from the image and the published format. A reader that trusts none of our software gets the same answer.

## Don't take our word for it, inspect the records

* [Corpus Hub](https://hub.ktema.systems/) holds the public demonstrations and measurements, and what each run costs in compute and memory.
* [Release Space](https://hub.ktema.systems/release/) holds the pre-commercial evaluation build, supported targets, and terms.
* [Product Pages](https://ktema.systems/ktema) describe what each layer is built to solve.
* [Documentation](https://docs.ktema.systems) holds the technical specs.

This blog unpacks the engineering behind those records. [The oldest record costs the same](/the-oldest-record-costs-the-same/) shows how a coordinate-addressed record stays flat while an index-first audit stack grows, and every number links to the record it came from.

## The takeaway

Ktema Systems exists to make autonomous work answerable. The stack records what ran, carries it across the link at the same address, binds it to what was asked, enforces what was allowed, and lets anyone independently prove the result.
