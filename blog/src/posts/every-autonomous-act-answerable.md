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
  <svg viewBox="0 0 680 288" role="img" aria-labelledby="fig-fragments">
    <title id="fig-fragments">The same run kept as four scattered fragments on the left and as one place holding one address on the right</title>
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
    <rect x="376" y="40" width="240" height="212" rx="2" class="fig-record" />
    <text x="392" y="62" class="fig-label">one address</text>
    <text x="392" y="84" class="fig-index">01</text>
    <text x="416" y="84" class="fig-card-title">request to action</text>
    <text x="392" y="106" class="fig-index">02</text>
    <text x="416" y="106" class="fig-card-title">what allowed it</text>
    <text x="392" y="128" class="fig-index">03</text>
    <text x="416" y="128" class="fig-card-title">what was asked and ran</text>
    <text x="392" y="150" class="fig-index">04</text>
    <text x="416" y="150" class="fig-card-title">is it real</text>
    <text x="392" y="172" class="fig-index">05</text>
    <text x="416" y="172" class="fig-card-title">who controlled</text>
    <text x="392" y="194" class="fig-index">06</text>
    <text x="416" y="194" class="fig-card-title">who stepped in</text>
    <text x="392" y="216" class="fig-index">07</text>
    <text x="416" y="216" class="fig-card-title">where to read</text>
  </svg>
  <figcaption>The same evidence, in two shapes: four tools that each hold a fragment, and one address that holds the run.</figcaption>
</figure>

## Mapping the layers

One address answers seven questions, and the stack assigns each to a layer. The table adds Aether, the transport link between the record and its reader.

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
  <svg viewBox="0 0 680 572" role="img" aria-labelledby="fig-run">
    <title id="fig-run">One run through the full stack: Ktema and Aether form the required core, and the surrounding layers are optional modules</title>
    <defs>
      <marker id="run-arrow" viewBox="0 0 6 6" refX="5" refY="3" markerWidth="6" markerHeight="6" orient="auto">
        <path d="M0 0 L6 3 L0 6 Z" class="fig-arrowhead" />
      </marker>
      <marker id="run-arrow-read" viewBox="0 0 6 6" refX="5" refY="3" markerWidth="6" markerHeight="6" orient="auto">
        <path d="M0 0 L6 3 L0 6 Z" class="fig-arrowhead-read" />
      </marker>
    </defs>
    <text x="16" y="52" class="fig-label">ONE RUN</text>
    <text x="610" y="52" class="fig-label" text-anchor="middle">RECORD</text>
    <line x1="40" y1="64" x2="40" y2="500" class="fig-spine" />
    <rect x="592" y="64" width="36" height="436" rx="2" class="fig-record" />
    <rect x="16" y="170" width="446" height="124" rx="3" class="fig-core" />
    <circle cx="40" cy="76" r="3.5" class="fig-dot" />
    <text x="56" y="80" class="fig-index">01</text>
    <text x="78" y="80" class="fig-name">Kletos</text>
    <text x="176" y="80" class="fig-layer">EXECUTION</text>
    <text x="78" y="98" class="fig-note">the request becomes action</text>
    <line x1="470" y1="76" x2="588" y2="76" class="fig-link" marker-end="url(#run-arrow)" />
    <circle cx="40" cy="134" r="3.5" class="fig-dot" />
    <text x="56" y="138" class="fig-index">02</text>
    <text x="78" y="138" class="fig-name">Krisis</text>
    <text x="176" y="138" class="fig-layer">JUDGMENT</text>
    <text x="78" y="156" class="fig-note">the bounds hold</text>
    <line x1="470" y1="134" x2="588" y2="134" class="fig-link" marker-end="url(#run-arrow)" />
    <circle cx="40" cy="192" r="3.5" class="fig-dot" />
    <text x="56" y="196" class="fig-index">03</text>
    <text x="78" y="196" class="fig-name">Ktema</text>
    <text x="176" y="196" class="fig-layer">RECORD</text>
    <text x="78" y="214" class="fig-note">every record, written by address</text>
    <line x1="470" y1="192" x2="588" y2="192" class="fig-link" marker-end="url(#run-arrow)" />
    <circle cx="40" cy="250" r="3.5" class="fig-dot" />
    <text x="56" y="254" class="fig-index">04</text>
    <text x="78" y="254" class="fig-name">Aether</text>
    <text x="176" y="254" class="fig-layer">TRANSPORT</text>
    <text x="78" y="272" class="fig-note">the record leaves the machine</text>
    <line x1="470" y1="250" x2="588" y2="250" class="fig-link" marker-end="url(#run-arrow)" />
    <circle cx="40" cy="308" r="3.5" class="fig-dot" />
    <text x="56" y="312" class="fig-index">05</text>
    <text x="78" y="312" class="fig-name">Dokime</text>
    <text x="176" y="312" class="fig-layer">ASSURANCE</text>
    <text x="78" y="330" class="fig-note">the result is verified</text>
    <text x="486" y="300" class="fig-label">reads it back</text>
    <line x1="588" y1="308" x2="470" y2="308" class="fig-link-read" marker-end="url(#run-arrow-read)" />
    <circle cx="40" cy="366" r="3.5" class="fig-dot" />
    <text x="56" y="370" class="fig-index">06</text>
    <text x="78" y="370" class="fig-name">Kleis</text>
    <text x="176" y="370" class="fig-layer">SECURITY</text>
    <text x="78" y="388" class="fig-note">authority is presented</text>
    <line x1="470" y1="366" x2="588" y2="366" class="fig-link" marker-end="url(#run-arrow)" />
    <circle cx="40" cy="424" r="3.5" class="fig-dot" />
    <text x="56" y="428" class="fig-index">07</text>
    <text x="78" y="428" class="fig-name">Telos</text>
    <text x="176" y="428" class="fig-layer">CONTINUITY</text>
    <text x="78" y="446" class="fig-note">an active run continues elsewhere</text>
    <line x1="470" y1="424" x2="588" y2="424" class="fig-link" marker-end="url(#run-arrow)" />
    <circle cx="40" cy="482" r="3.5" class="fig-dot" />
    <text x="56" y="486" class="fig-index">08</text>
    <text x="78" y="486" class="fig-name">Delta</text>
    <text x="176" y="486" class="fig-layer">OPERATION</text>
    <text x="78" y="504" class="fig-note">the run is read</text>
    <line x1="588" y1="482" x2="470" y2="482" class="fig-link-read" marker-end="url(#run-arrow-read)" />
    <line x1="16" y1="520" x2="664" y2="520" class="fig-divider" />
    <text x="664" y="540" class="fig-label" text-anchor="end">SURROUNDING LAYERS · OPTIONAL MODULES</text>
  </svg>
  <figcaption>The core is Ktema with Aether. The layers around it are optional modules; assurance and operation read the record back.</figcaption>
</figure>

Every run follows the same path. A request becomes an action only after the bounds are fixed: what the action may do, what it may spend, and who may authorize it. Those limits are written down before anything moves, so the record keeps why an action was allowed, held, or refused as well as what it produced.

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

Read the block against the seven questions.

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
