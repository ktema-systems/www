---
title: "The state crosses without a parser"
description: >-
  One architecture's history becomes queryable state on another with no schema, serializer,
  parser, or database between them: the same coordinates answer the same bytes where the record
  lands.
ktma:
  order: 24
  line: "second-reader"
  products: ["Ktema", "Aether"]
  platforms: ["bare-metal", "host"]
  shows: >-
    A record written by one architecture is answered at the same coordinate by a different
    architecture with no format translation or parsing step in the path.
---

## Purpose

To show that the format is the only interface between chips. A writer on one architecture stores
its history in its own medium; a reader on another architecture opens the same bytes at the same
coordinates and answers a query without a schema, serializer, parser, migration, or database
import. The demonstration removes the translation layer rather than comparing two ways of running
it.

## Procedure

1. Write a record set on the first architecture and record the coordinates and answers it gives for a chosen query.
2. Move the raw medium bytes to a second architecture with a different instruction set, with no conversion in the path.
3. Ask the same coordinates on the second architecture and compare the bytes and answers side by side.
4. Run a range query on the second architecture and print the working memory the reader uses.
5. Repeat the transfer to a third architecture and answer the same coordinates again.

## Preconditions

- At least two architectures whose toolchains share no runtime.
- A raw transfer of the medium or its bytes that does not rewrite them.
- Coordinates and a query chosen before the transfer.

## Deliverable

A take of the same coordinates answered on each architecture, with the raw bytes, the answers, and the reader's working memory on screen and no parser in the path.

## Verification

Byte equality of the stored volume and answer equality per coordinate across the architectures, with each reader built from the same format definition and no translation step.
