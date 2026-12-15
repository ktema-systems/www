---
title: Running is easy. Answering afterward is hard.
description: "What Ktema Systems builds, explained through one run: the request, the execution, the bounds, the record, the transport, and the check."
date: 2026-12-08
---

Getting a machine to do something is rarely the hard part anymore. A robot arm picks up a part on a bench. An autonomous agent pushes a new configuration to production. An engineer clicks approve on a release.

Starting the action takes milliseconds. The hard part arrives five minutes, or five months, later, when something goes sideways and someone asks: *What exactly was supposed to happen here, what actually ran, and who gave it the green light?*

At Ktema Systems, the whole company fits in one line: **every autonomous act, answerable.**

The easiest way to explain what we build is to walk through a single run from start to finish.

## The questions a run leaves behind

Every autonomous system leaves digital exhaust. A text log on a local drive. A policy trace in some cloud dashboard. A Slack thread where a human weighed in. A video feed on an SD card.

The evidence exists. The shape is wrong. To audit a run, you stitch those fragments together by hand, and the answer depends on who did the stitching.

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

A record becomes genuinely useful when one address answers seven questions:

1. How did a request become an action?
2. What allowed it to happen?
3. What was asked, and what actually ran?
4. Is the result real?
5. Who was in control?
6. How did a human step in?
7. Where do you read all of it?

Today those answers live in tools that do not talk to each other. Our stack collapses them into one address.

## Mapping the layers

We built a dedicated layer for each link in that chain, and named each layer after the job it does.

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

Aether is the transport half of the record layer: Ktema keeps the record, and Aether carries it across a physical link to a reader that is not the machine that wrote it. The seven questions remain the spine of the run; the table adds the link that carries the record between them.

The table is the map. The run below is the path through it, walked in the order the questions are asked.

The record engine, record transport, and the check have working surfaces today; the layers around them are at earlier stages.

## Anatomy of a single run

<figure>
  <svg viewBox="0 0 680 540" role="img" aria-labelledby="fig-run">
    <title id="fig-run">One run passing through the layers that act, each writing into the record layer, the transport layer carrying it to the reader, and two layers reading it back</title>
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
  </svg>
  <figcaption>A run passes through the layers that act, and each writes into the record layer. Aether carries the record to the reader, and assurance and operation read it back.</figcaption>
</figure>

**Intent enters the system.** Everything starts with a request. **Kletos** is the execution fabric that carries that intent across software agents, physical hardware, and human operators. It keeps the original request bound to the resulting actions and outcomes, no matter how many boundaries it crosses.

**The bounds kick in.** Before anything moves, **Krisis** enforces hard operating limits on actions, models, compute spend, and authority directly on the machine. If a run tries to step outside its bounds, Krisis either blocks it cold or holds it for human sign-off, and writes that judgment down.

**The record is written.** This is where **Ktema**, our core record engine, does the heavy lifting. An audit stack built on log files and a search index answers these questions by scanning and joining, and that works until the volume grows: the index becomes one of the largest things you operate, and the oldest records, the ones an audit is most likely to ask about, are the most expensive to read. Ktema is built the other way around. The record is addressed by coordinate rather than indexed by term, so a run from two years ago is as cheap to inspect as one from two seconds ago, and working memory stays flat as the record grows. Flat here is the read and the working memory; the write path is a separate budget. The record layer has two halves: Ktema keeps the record and **Aether** carries it across a physical link.

**The record leaves the machine.** **Aether** is the transport layer of the record system. It moves Ktema records over a physical link, radio, serial, optical, or network, with the coordinate, framing, and payload intact. A host collects the same record at the same address, so a reader does not need the device to stay connected or the cable to stay attached.

**The result is checked.** Software logs can lie, and sensors can glitch. **Dokime** checks whether the outcome actually happened. Real hardware runs across degraded media and injected faults, and an independent reader recomputes the record's hash and checks the signature at its address, so the evidence is verified without trusting the machine that produced it.

**Authority is anchored in the physical world.** Software tokens are easy to copy or spoof. **Kleis** is the physical gate into the record: the hardware key a holder presents at the machine, the cryptographic seal that renders a forged copy worthless, and the machine's own account of which key was present, and when.

**A human takes the wheel.** Autonomous systems do not always fail cleanly; sometimes an operator needs to intervene mid-flight. **Telos** is the execution continuity layer: it encapsulates an active run and continues it on another machine at the same record, with its context, bounds, and history intact.

**The run is read.** **Delta** is the operational cockpit on top of the stack. Instead of grepping through raw text files, an operator replays a run visually, diffs it against a previous baseline, and sees every policy decision next to the action it governed.

By the time the run finishes, you are not hoping the logs survived. You have one address that answers all seven questions, backed by a check anyone can run from the bytes alone, and the record can travel over Aether without losing that address.

## What one address prints

One command, one address, and the run comes back. The file is the 64 KiB flash image the run wrote. The reader opens it where it lies, hashes what it finds, and asks the address the failed inspection was recorded under. No server, no index, no export.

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

The same bytes cross an Aether link when the reader sits on another machine; the address and the audit output stay the same.

This is one run from one plant. The same address form holds for a robot, a release, or a dose: the fields change, the questions do not.

Read the block against the seven questions.

* `[FIELD]` is what was asked and what ran: one bore, one measurement, one limit, one verdict, one operator.
* `[ORIGIN]`, `[CREATOR]`, and `[TIME]` place it: the station, the writing process, the second.
* `[INTEGRITY]` is the reader hashing the payload and comparing it with the hash the record states, so the bytes and the claim agree without trusting either.
* `[CONTRACT]` is the plant's own rulebook applied: the required fields, the units, and whether the verdict follows from the measurement and the limit. The two lines under it are the reader refusing to assume a unit. Whether a record must state one is the plant's decision, written in the same file.
* `[INTENT]` is a human stepping in: the disposition quality opened on the failure, and the recheck that closed it. Neither record overwrote the other.
* `[ATTEST]` is authority: the signature checked against the key the plant bound to the operator who signed.

Every line comes from the image and the published format. A reader that trusts none of our software gets the same answer.

## Don't take our word for it, inspect the records

Working surfaces and raw measurements are public.

* **[Corpus Hub](https://hub.ktema.systems/)** is where we keep the public demonstrations and hard numbers, showing live surfaces running and exactly what each run costs in compute and memory.
* **[Release Space](https://hub.ktema.systems/build/)** hosts the pre-commercial evaluation build of the Ktema record engine, complete with supported hardware targets and evaluation terms.
* **[Product Pages](https://ktema.systems/ktema)** break down what each layer is built to solve.
* **[Documentation](https://docs.ktema.systems)** holds the low-level technical specs.

This blog is where we unpack the engineering decisions behind those public records. [The oldest record costs the same](/the-oldest-record-costs-the-same/) takes the hardest claim in this one apart: how a coordinate-addressed record stays flat while an index-first audit stack grows, and why a two-year-old record can be as cheap to read as a two-second-old one. Every number in it links to the record it came from.

## The takeaway

Ktema Systems exists to make autonomous work answerable. We record what actually ran, carry it across the link at the same address, bind it to what was asked, enforce what was allowed, and give you a way to independently prove the result.

That is the whole company. The rest of the stack is what it takes to keep that promise when things get messy in the real world.
