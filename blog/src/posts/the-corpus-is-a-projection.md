---
title: The corpus is a projection
description: The hub does not hold the corpus. It takes an export, checks it against its digest, and draws the pages the export states.
date: 2026-12-02
---

The corpus is measured elsewhere. A producer repository records a run, writes the record as an export, and publishes it. The hub fetches that export, checks it against its own digest, and builds the site from what the export states.

The build never reaches into a producer's checkout. What crosses the boundary is the export and its digest, so the two repositories stay independent of each other's internals.

## What the boundary buys

A page and the record behind it cannot drift apart without the digest changing. A build that takes the export either has the corpus the producer published or stops.

The same rule governs the measurements. The numbers a page draws come from the export, not from a copy typed into a page.

## What the boundary costs

The hub cannot show a record the export does not carry. A run that exists only in a local checkout is not on the hub until it is exported and published.

That is the trade the arrangement makes: a smaller set of pages, each one traceable to the record it renders.
