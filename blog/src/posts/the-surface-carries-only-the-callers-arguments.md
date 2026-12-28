---
title: "The surface carries only the caller's arguments"
description: "A thin C boundary over a Rust engine looks finished until it begins answering questions that belong to the caller. What a surface may own, what it must pass through, and what changes while the interface is still unpublished."
date: 2026-12-28
---

A C ABI is supposed to be the quiet part of a system. It takes a call, carries values across a language boundary, and returns what the engine said. It has no opinion, no hidden policy, and no second copy of the rules.

Ours was not that quiet. The C surface is a thin layer over a Rust engine: it lets firmware written in C call code whose source of truth is Rust. Three kinds of decisions sat one layer away from their proper place: identity, time, and refusal. Each belongs to the caller or the engine, and the boundary is tested so both sides tell the same story.

## What the surface had taken

Identity and time enter through the open call:

```text
before:  open()                  identity and clock came from the surface
after:   open(project, clock)    identity and clock come from the caller
```

Identity had a default inside the surface. The open path carried a compiled-in project name, so the adapter had already answered a question that belongs to the caller; the call now carries that name.

Time and refusal had moved into the surface as well. A fixed clock was written into the library, and a few malformed inputs were refused before the engine saw them: an empty identifier, an impossible count, a value outside the engine's range, and a query in the wrong form. Each refusal was a second implementation of an engine rule, with its own wording. The surface keeps no default clock and refuses no input on the engine's behalf. The caller supplies the clock, and the engine alone refuses a call and says why.

## A membrane with one job

An interface has one job: carry the call in and the engine's answer out without altering either. It may translate types and map an error back to the caller. What the engine would have decided stays with the engine.

Thin and untested are separate claims. A boundary that only carries values still has to prove it carries them without altering them, and has to fail for the same reasons as the path beside it.

<figure>
  <svg viewBox="0 0 680 210" role="img" aria-labelledby="fig-surface">
    <title id="fig-surface">A caller passes the project and the clock through the C surface to the Rust engine, which returns the answer or the refusal</title>
    <defs>
      <marker id="surface-in" viewBox="0 0 6 6" refX="5" refY="3" markerWidth="6" markerHeight="6" orient="auto">
        <path d="M0 0 L6 3 L0 6 Z" class="fig-arrowhead" />
      </marker>
      <marker id="surface-out" viewBox="0 0 6 6" refX="5" refY="3" markerWidth="6" markerHeight="6" orient="auto">
        <path d="M0 0 L6 3 L0 6 Z" class="fig-arrowhead-read" />
      </marker>
    </defs>
    <text x="0" y="14" class="fig-label">C CALLER</text>
    <text x="340" y="14" class="fig-label" text-anchor="middle">C SURFACE</text>
    <text x="680" y="14" class="fig-label" text-anchor="end">RUST ENGINE</text>
    <rect x="0" y="34" width="168" height="120" rx="2" class="fig-card" />
    <text x="16" y="58" class="fig-name">firmware</text>
    <text x="16" y="84" class="fig-card-note">names the project</text>
    <text x="16" y="104" class="fig-card-note">supplies the clock</text>
    <rect x="256" y="34" width="168" height="120" rx="2" class="fig-card" />
    <text x="340" y="58" class="fig-name" text-anchor="middle">C surface</text>
    <text x="340" y="84" class="fig-card-note" text-anchor="middle">translate types</text>
    <text x="340" y="102" class="fig-card-note" text-anchor="middle">carry values</text>
    <text x="340" y="120" class="fig-card-note" text-anchor="middle">map the answer</text>
    <rect x="512" y="34" width="168" height="120" rx="2" class="fig-card" />
    <text x="528" y="58" class="fig-name">engine</text>
    <text x="528" y="84" class="fig-card-note">decides the rule</text>
    <text x="528" y="104" class="fig-card-note">returns the answer</text>
    <line x1="174" y1="76" x2="250" y2="76" class="fig-link" marker-end="url(#surface-in)" />
    <line x1="430" y1="76" x2="506" y2="76" class="fig-link" marker-end="url(#surface-in)" />
    <line x1="506" y1="132" x2="430" y2="132" class="fig-link-read" marker-end="url(#surface-out)" />
    <line x1="250" y1="132" x2="174" y2="132" class="fig-link-read" marker-end="url(#surface-out)" />
    <text x="0" y="180" class="fig-card-note">the surface makes the call possible and makes the answer honest</text>
    <text x="680" y="180" class="fig-card-note" text-anchor="end">it decides nothing the engine owns</text>
  </svg>
  <figcaption>The C surface between the caller and the engine. Values cross in both directions; policy stays on the engine side.</figcaption>
</figure>

A rule kept at the boundary exists twice. The copies agree in the tests and drift in the release after, and the drift appears as an error that only one language can produce. A constant is a rule in disguise. An alignment, a limit, or a cardinality written once in the header and again in the core is two facts pretending to be one. The surface asks the core for the value it needs, and the build checks that the copies agree. If a value belongs to the contract, it belongs in one place.

## Break it while it is free

The surface had never been released to an integrator, so no compatibility promise bound it. An interface with a version number does not yet carry a promise.

The unpublished surface is version zero. No compatibility shim stands for a caller that does not exist; a shim would preserve the mistake, and a migration path would carry the old shape into the first release. The cheapest moment to break an interface is before the first consumer pins it.

## Proof at the boundary

Thin is a property of the design, so the tests hold the boundary to its own failure modes and leave the engine's domain rules where they are. Four checks pin the surface itself.

<figure>
  <svg viewBox="0 0 680 158" role="img" aria-labelledby="fig-boundary">
    <title id="fig-boundary">Four checks the tests pin on the C surface: shape, safety, same refusal, and package</title>
    <text x="340" y="16" class="fig-label" text-anchor="middle">TESTS PIN THE C SURFACE</text>
    <line x1="0" y1="28" x2="680" y2="28" class="fig-divider" />
    <line x1="79" y1="28" x2="79" y2="50" class="fig-dash" />
    <line x1="253" y1="28" x2="253" y2="50" class="fig-dash" />
    <line x1="427" y1="28" x2="427" y2="50" class="fig-dash" />
    <line x1="601" y1="28" x2="601" y2="50" class="fig-dash" />
    <rect x="0" y="50" width="158" height="94" rx="2" class="fig-card" />
    <text x="14" y="70" class="fig-label">01</text>
    <text x="14" y="92" class="fig-name">shape</text>
    <text x="14" y="112" class="fig-card-note">layout and codes match</text>
    <text x="14" y="128" class="fig-card-note">C and C++ compile</text>
    <rect x="174" y="50" width="158" height="94" rx="2" class="fig-card" />
    <text x="188" y="70" class="fig-label">02</text>
    <text x="188" y="92" class="fig-name">safety</text>
    <text x="188" y="112" class="fig-card-note">null refused at the edge</text>
    <text x="188" y="128" class="fig-card-note">no panic, buffer intact</text>
    <rect x="348" y="50" width="158" height="94" rx="2" class="fig-card" />
    <text x="362" y="70" class="fig-label">03</text>
    <text x="362" y="92" class="fig-name">same refusal</text>
    <text x="362" y="112" class="fig-card-note">Rust and C return</text>
    <text x="362" y="128" class="fig-card-note">same code and reason</text>
    <rect x="522" y="50" width="158" height="94" rx="2" class="fig-card" />
    <text x="536" y="70" class="fig-label">04</text>
    <text x="536" y="92" class="fig-name">package</text>
    <text x="536" y="112" class="fig-card-note">entries match exports</text>
    <text x="536" y="128" class="fig-card-note">artifact example builds</text>
  </svg>
  <figcaption>Four checks the tests pin on the C surface: shape, safety, same refusal, and package. The engine's domain rules stay on the engine side.</figcaption>
</figure>

## The checks in practice

Three jobs hold the four checks, run against the packaged artifact: `include/abi.h` and `lib/libengine_capi.a`. The names and paths above are a generalized reproduction of the jobs, not the build's own source.

```sh
# The header compiles as C and as C++.
printf '#include "abi.h"\n' \
  | cc -std=c11 -Wall -Wextra -Werror -I include -x c -c - -o /tmp/header.c.o
printf '#include "abi.h"\n' \
  | c++ -std=c++17 -Wall -Wextra -Werror -I include -x c++ -c - -o /tmp/header.cxx.o

# The header's entry points and the library's exports are one set.
# The two critical hooks are supplied by the integrator, not the library.
grep -E '^[A-Za-z_][A-Za-z0-9_ *]*abi_[a-z0-9_]*\(' include/abi.h \
  | sed -E 's/.*[ *](abi_[a-z0-9_]+)\(.*/\1/' \
  | grep -v -x -F -e abi_enter_critical -e abi_exit_critical \
  | LC_ALL=C sort -u > /tmp/declared
nm --defined-only --extern-only lib/libengine_capi.a \
  | awk '$3 ~ /^_?abi_/ { print $3 }' \
  | sed -E 's/^_(abi_.*)$/\1/' \
  | LC_ALL=C sort -u > /tmp/defined
diff -u /tmp/declared /tmp/defined
```

The equivalence job runs the same operations through the Rust engine and the C surface and compares every identifier, payload, frame, and error. The refusal case reads like this:

```rust
let code = unsafe { abi_claim_intent(handle, missing.as_ptr(), c"worker".as_ptr()) };
let reason = block_on_ready(engine.claim_intent("missing", "worker"))
    .expect_err("the engine claimed an absent intent")
    .to_string();
assert_eq!(code, ABI_ERR_ENGINE);
assert_eq!(c_last_error(), reason);
```

The full job also compares the image both paths leave behind. 

## What the caller holds

The caller supplies the project and the clock when it opens a session. Handles remain opaque, errors remain the engine's, and the host stack keeps its own storage and its own path. What comes back is a surface with fewer places to disagree with the engine.

A good C ABI is small in the way a good contract is small. It names the parties, moves the values, and records what each side said. The moment it starts answering for the engine, it becomes a second product with a second set of bugs.

The surface is thinner now.
