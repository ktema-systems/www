---
title: "The release that checks itself"
description: >-
  What a product team receives when it adopts the record layer: one package that builds and checks
  itself on its own targets before anything is linked into a product.
ktma:
  order: 15
  line: "attaches-to-what-a-team-ships"
  products: ["Ktema"]
  platforms: ["bare-metal", "host"]
  shows: >-
    A team can receive the record layer as one self-checking package rather than a source tree to
    integrate, and confirm it builds and runs on its own targets.
---


## Procedure

1. Assemble the release bundle for each target class the host can build.
2. Unpack the archive into an empty directory, build the example from it, and run it.
3. Compare the entry points the library exports with the ones the header declares.
4. Publish the bundle at an address the demonstration can link to.

## Preconditions

- An address to serve the archive from.
- The licence terms an evaluation copy is distributed under.

## Deliverable

A download, its manifest, and the counts the example printed.

## Verification

A packaging check of the released archive.
