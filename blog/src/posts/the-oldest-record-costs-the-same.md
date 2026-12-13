---
title: The oldest record costs the same
description: "A point read at a thousand records and at ten thousand, and the catalog each store has to keep. Why an old record is not more expensive than a new one."
date: 2026-12-13
---

An audit asks about the oldest record first. That is the record most likely to be missing, and in most systems it is also the most expensive to read.

A database keeps an index. An append log keeps an address map. A file system keeps a directory. Each of them grows with the history, and each of them has to be opened and walked before the oldest byte can be found. The record did not get slower. The catalog did.

## One read, two volumes

We measured a point read at two volumes on the same host.

| Records | Volume | One record by address |
| --- | --- | --- |
| 1,000 | 485 KB | 1.46 µs |
| 10,000 | 4.9 MB | 1.13 µs |

The volume grew tenfold. The read did not. The address is computed from the record, so the reader goes to the place the record names instead of searching a structure that grew around it.

## What the catalog costs

The same workload ran against an append log and SQLite, from a thousand records to a million. The measurement is a table of bytes on the medium, the volume, the open, a point read, and the index each store has to hold.

The append log's address map reaches 64 MB at a million records. The engine's index stays flat. One store pays for the history twice, once in the records and once in the catalog. The other pays once.

## Why an old record is not special

A record from two years ago and a record from two seconds ago are the same shape. Neither is at the front of a queue, and neither is behind a structure that has to be rebuilt. The reader computes the address and reads.

For an audit, that changes which question is cheap. "What happened last week" and "what happened in the first month" cost the same kind of read.

## How it was measured

The sweep runs on a host, in a release build, with 51 samples per point. It covers a thousand and ten thousand records. The benchmark table covers a thousand to a million across three stores.

The measurements, including the path the page does not measure, are [Measurements](https://hub.ktema.systems/bench/).
