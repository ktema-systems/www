---
title: A page is a file
description: The blog is a third Astro root beside the company site and the corpus hub, and it reads its pages the same way the hub does.
date: 2026-12-03
---

The blog is a directory of Markdown files. Each file states a title, a description, a day, and then the prose. A build reads the files, orders them by day, and draws a list and a page for them.

Markdown is the source rather than an export of one. A sentence is edited where it is written, and the page is a rendering of that file.

## One reader

The corpus hub reads its documents through `lib/site/documents.ts`. The reader repairs a missing title from the file name, repairs a missing description from the first line of the body, and leaves out a document it cannot draw with the file path printed.

The blog uses the same reader. A post that does not fit is treated the same way a hub document is, which means the two surfaces cannot disagree about what a document is.

## One chrome

The bar above this page is `lib/site/Bar.astro`. The ground, the measure, the bar's glass and the two shapes for a page of writing are in `lib/styles/`. The corpus hub imports the same files.

The two surfaces are almost twins because they are drawn from one set of rules. What differs is what they publish: the hub publishes a corpus of demonstrations and measurements, and the blog publishes the writing around it.
