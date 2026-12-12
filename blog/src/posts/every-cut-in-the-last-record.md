---
title: "Every cut in the last record"
description: "A durability contract tested one byte at a time: 1,300 cuts through the end of a log, and the record count steps only at the boundary."
date: 2026-12-10
poster: "/figures/every-cut-in-the-last-record.svg"
posterAlt: "A record count that steps from 7 to 6, 4, 2 and 0 as the cut deepens to 4,000 bytes, and never rises."
---

The durability contract is one sentence: a torn append loses the append, and the record before it stays. The sentence is easy to write. The bytes between one write and the next are where it has to be true.

The first test cut the power at one point, four bytes off the end of the log. It passed. One point says nothing about the other five hundred bytes of the entry, so we made every byte a cut point.

## The sweep

The sweep takes every byte of the log's last 600 bytes as a cut point, then every sixty-fourth byte of the rest of the log to its end. Each point is a run: an image with that many bytes dropped from the log, and a second run that opens what is left and reports what it finds. 1,300 runs, about eight seconds on the host tier.

The sweep runs on the host because the same sweep on the device would take twenty minutes. The device check compares the two tiers' media byte for byte, so the format under the sweep is the format the device writes.

## What it found

Every one of the 1,300 points opens and passes. The record count never rises as the cut deepens. It steps:

```text
cut 1..530     7 records
cut 531..600   6 records
cut 1000       6 records
cut 2000       4 records
cut 3000       2 records
cut 4000       0 records
```

The last entry is 530 bytes, so a cut of 530 takes it exactly and a cut of 531 reaches into the entry in front of it. The count steps there and nowhere else inside the record. That is the property the contract's sentence needs: a reader that sees an entry it cannot commit does not take the entry before it as well.

At 4,000 bytes the count is zero and the run still passes. The first entries do not survive, and the reader reports an empty volume rather than an error.

## What the sweep does not do

A cut here leaves zeros in the bytes that were not written. A real part leaves whatever the cell held, which for an append-only log is the previous contents of that area. A medium whose tail is stale is a state this sweep does not produce. It is the same class of hazard as a torn append, with a different byte pattern.

Wear is not modelled. The medium in this test is RAM, and every byte of it is written as many times as a scenario asks. The sweep says nothing about a part whose cells have been written to their limit.

The sweep is about the log's end. A record that is complete and wrong, which is what a corrupted medium produces, is not a state these runs create.

## Why it matters

The record is the answer to the question the run left behind. If a cut can take the record before the one being written, the answer changes with the power, and no audit can rest on it. The sweep is how the sentence becomes a property: every cut, one run, and the count steps at the boundary the contract names.

A record that survives is the one the reader reports. An empty volume is a report, not a failure. That distinction is what makes a record something an audit can rest on.
