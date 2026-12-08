---
title: Running is easy. Answering afterward is hard.
description: "What Ktema Systems builds, explained through one run: the request, the execution, the bounds, the record, and the check."
date: 2026-12-08
---

A robot moves a part on a bench. An agent changes a deployment. A person approves a release.

Each act is ordinary. Each one is also easy to start. The difficult part begins after it happens. Can you say what was asked, what actually ran, what allowed it, who was in control, and whether the result is real?

Ktema Systems builds the layers that answer those questions. The company states the idea in one sentence: every autonomous act, answerable. This post explains what that sentence means by following a single run.

## Five questions after the act

An autonomous act leaves a trail. A log file, a screenshot, a chat thread, a person's memory. The trail becomes useful when it answers the questions at one address.

- What was asked for?
- What ran?
- What allowed it?
- Who was in control?
- Can the result be checked independently?

In practice, the answers often live in different tools. A log answers what ran. A policy engine answers what was allowed. A recording answers what a person saw. A run becomes answerable when the answers share one record and one address.

## The layers

Ktema Systems builds one layer for each part of that answer. The product names are labels on the layers.

| Question | Layer | Product |
|---|---|---|
| What was asked, and what ran | Record | [Ktema](https://ktema.systems/ktema) |
| How intent becomes action | Execution | [Kletos](https://ktema.systems/kletos) |
| What allowed it | Judgment | [Krisis](https://ktema.systems/krisis) |
| Where the run is read | Operation | [Delta](https://ktema.systems/delta) |
| How a person joins a live run | Transport | [Telos](https://ktema.systems/telos) |
| Who was in control | Authorization | [Kleis](https://ktema.systems/kleis) |
| Whether the result is real | Assurance | [Dokime](https://ktema.systems/dokime) |

The table is a map. The run below is one path through it.

## One run

A request enters as intent. Kletos carries it across software agents, hardware, and people, and links the request to the action and the outcome.

Krisis sets operating bounds on actions, models, cost, and authority. It enforces the bounds on the machine and ties each decision to the record. A run that crosses a bound is blocked or held for approval, and the decision is written down.

Ktema is the record engine. It is a portable multi-dimensional query engine: working memory does not grow with the log, and a question is answered without an index to maintain. That design is what lets the record stay useful after the run is old.

Delta reads the run in one space. On the Ktema stack it is the cockpit. A person can replay the run, compare it with another run, and see the decisions beside the actions.

Telos lets a person step into an active run, intervene in real time, and continue across machines without losing state.

Kleis is the physical gate into the record: the key a holder presents, the seal that makes a copy worth nothing, and the proof that the holder was there.

Dokime checks the physical result. Real parts run across media and faults, independent hardware recomputes the run, and the result is checked at its address.

The run ends with a record that can answer the five questions, and with a check that does not depend on the machine that produced it.

## What is public

The Corpus Hub publishes the demonstrations and measurements behind this stack. A demonstration shows a surface running. A measurement states what a run cost. The release space holds the Ktema record engine as a pre-commercial evaluation build, with the targets it runs on, what arrives, and the terms it is sent under.

- [The Corpus Hub](https://hub.ktema.systems/) holds the records.
- [The release space](https://hub.ktema.systems/build/) states the evaluation build and its terms.
- [The product pages](https://ktema.systems/) state what each layer is for.
- [The documentation](https://docs.ktema.systems) carries the technical detail.

The records are public so a reader can check the work. The blog is where the reasoning behind those records is written down. A post takes one decision, one run, or one failed attempt, and links back to the record it belongs to.

## The sentence to remember

Ktema Systems makes autonomous work answerable. It records what ran, binds the run to what was asked, enforces what was allowed, and lets someone check the result.

That is the whole company in one sentence. The rest of the stack is how the sentence holds under load.
