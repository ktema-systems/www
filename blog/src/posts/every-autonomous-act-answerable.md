---
title: Running is easy. Answering afterward is hard.
description: "What Ktema Systems builds, explained through one run: the request, the execution, the bounds, the record, and the check."
date: 2026-12-08
---

Getting a machine to do something is rarely the hard part anymore. A robot arm picks up a part on a bench. An autonomous agent pushes a new configuration to production. An engineer clicks approve on a release.

Starting the action takes milliseconds. The real headache starts five minutes—or five months—later, when something goes sideways and someone asks: *What exactly was supposed to happen here, what actually ran, and who gave it the green light?*

At Ktema Systems, we sum up our entire reason for existing in four words: **every autonomous act, answerable.**

Instead of throwing a wall of architecture diagrams at you, the easiest way to explain what we are building is to walk through a single run from start to finish.

## The five questions you can't easily answer today

Every time an autonomous system acts, it leaves behind digital exhaust. You end up with a text log on a local drive, a policy trace in some cloud dashboard, a Slack thread where a human weighed in, and a video feed sitting on an SD card.

When you need to audit a run, you have to stitch those fragments together by hand. A record only becomes genuinely useful when you can point to a single address and get clear answers to five questions:

1. **What was asked for?**
2. **What actually ran?**
3. **What allowed it to happen?**
4. **Who was in control?**
5. **Can we prove the result is real without trusting the machine that made it?**

Right now, those answers live in completely different tools that don't talk to each other. Our stack is designed to collapse them into one unified record.

## Mapping the layers

We built a dedicated layer for each part of that accountability chain. Instead of hiding behind abstract jargon, we named each layer after the specific job it does:

| The Question | The Layer | The Product |
| --- | --- | --- |
| What was asked, and what ran? | Record | [Ktema](https://ktema.systems/ktema) |
| How does intent become action? | Execution | [Kletos](https://ktema.systems/kletos) |
| What allowed it to happen? | Judgment | [Krisis](https://ktema.systems/krisis) |
| Where do you read the run? | Operation | [Delta](https://ktema.systems/delta) |
| How does a human step into a live run? | Transport | [Telos](https://ktema.systems/telos) |
| Who was actually in control? | Authorization | [Kleis](https://ktema.systems/kleis) |
| Is the physical result real? | Assurance | [Dokime](https://ktema.systems/dokime) |

Think of that table as the map. Now, let's trace what happens when a real run moves through it.

## Anatomy of a single run

**First, intent enters the system.** Everything starts with a request. **Kletos** is the execution fabric that carries that intent across software agents, physical hardware, and human operators. It makes sure the original request stays permanently bound to the resulting actions and outcomes, no matter how many boundaries it crosses.

**Next, the boundaries kick in.** Before anything moves, **Krisis** enforces hard operating limits on actions, models, compute spend, and authority directly on the machine. If a run tries to step outside its bounds, Krisis either blocks it cold or holds it for human sign-off—and writes that exact judgment down.

**Underneath it all, the record is written.** This is where **Ktema**, our core record engine, does the heavy lifting. Traditional databases choke on continuous physical telemetry because indexes bloat and memory balloons. Ktema is a portable, multi-dimensional query engine: its working memory stays flat regardless of how big the log gets, and it answers queries without maintaining heavy indexes. That means a record from two years ago is just as fast and cheap to inspect as one from two seconds ago.

**When you need to see what is happening, you open Delta.** Delta is the operational cockpit sitting on top of the stack. Instead of grepping through raw text files, an operator can replay a run visually, diff it against a previous baseline, and see every policy decision right next to the physical action it governed.

**If a human needs to take the wheel, Telos handles the handoff.** Autonomous systems don't always fail cleanly; sometimes an operator needs to intervene mid-flight. Telos lets a person step directly into an active run, take control in real time, and hand state cleanly across machines without dropping context.

**Authority is anchored in the physical world via Kleis.** Software tokens are easy to copy or spoof. Kleis acts as the physical gate into the record—the hardware key a holder presents, the cryptographic seal that renders a forged copy worthless, and hard proof that an authorized human was physically present.

**Finally, Dokime verifies the physical truth.** Software logs can lie, and sensors can glitch. Dokime checks whether the physical outcome actually happened. Real hardware runs across degraded media and injected faults while independent hardware recomputes the run, verifying the result directly at its address.

By the time the run finishes, you aren't left hoping the logs survived. You have a single, self-contained record that answers all five questions—backed by verification that doesn't rely on blindly trusting the machine that did the work.

## Don't take our word for it—inspect the records

We don't want this to read like vaporware, so we publish our working surfaces and raw measurements out in the open.

* **[The Corpus Hub](https://hub.ktema.systems/)** is where we keep the public demonstrations and hard numbers—showing live surfaces running and exactly what each run costs in compute and memory.
* **[The Release Space](https://hub.ktema.systems/build/)** hosts the pre-commercial evaluation build of the Ktema record engine, complete with supported hardware targets and evaluation terms.
* **[The Product Pages](https://ktema.systems/)** break down what each layer is built to solve.
* **[The Documentation](https://docs.ktema.systems)** holds the low-level technical specs.

This blog is where we unpack the engineering decisions behind those public records. Going forward, each post will zoom in on a single architectural trade-off, a specific run, or an experiment that broke—and link straight back to the underlying record so you can verify it yourself.

## The takeaway

Ktema Systems exists to make autonomous work answerable. We record what actually ran, bind it to what was asked, enforce what was allowed, and give you a way to independently prove the result.

That is the entire company in a nutshell. The rest of our stack is simply what it takes to keep that promise when things get messy in the real world.
