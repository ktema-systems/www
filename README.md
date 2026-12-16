# www

The Ktema Systems site. Three Astro roots in one repository: `home/` is the company
site, `demo/` is the demonstration center, `blog/` is the writing. Static output.

## Run

```
npm install
npm run dev          # home
npm run dev:demo     # corpus hub
npm run dev:blog     # blog
npm run build        # home into dist/
npm run build:demo   # corpus hub into demo-dist/
npm run build:blog   # blog into blog-dist/
npm run check:blog   # type-check and build the blog
npm run test:packages
```

`./run.sh` vacuums the corpus locally from a sibling `ktema` checkout, serves all three
sites, with the cockpit from a sibling `kletos` checkout. `./run.sh --sync` stops after
the local vacuum and hub build. `./run.sh --home` and `./run.sh --blog` serve one surface
each, with no cockpit and no corpus take. `npm run demo` starts the center beside a local
cockpit and stops the preview with it. `DELTA_URL` points the center at a cockpit this
host does not serve.

While the hub dev server runs, `demo/corpus-watch.mjs` watches the corpus sources in
`KTEMA_DIR` and re-runs `tools/corpus/vacuum.mjs` on a change, then refreshes the content
layer and reloads the page. Edits under `ktema/corpus/docs` therefore appear in the local
hub without rerunning `run.sh`.

`tools/corpus/vacuum.mjs` is the single corpus vacuum. It resolves the volume daemon from a
local build in the ktema checkout or from the `daemon` release asset in
`ktema-systems/ktema` (verifying its digest), runs ktema's export, assembles the hub index,
and records the export and index to `ktema-systems/corpus-board`. Without `--record` it
takes the export locally; with `--record` it takes the export pinned to the commit it
recorded.

Publishing runs in `.github/workflows/ci.yml`. A pull request verifies the site against the
last published corpus-board export. A push to main, a manual dispatch, or a
`repository_dispatch` of type `corpus` checks out the ktema source, vacuums and records it,
builds the homepage, blog, and corpus hub, and publishes the verified build trees to the
`ktema-www`, `ktema-blog`, and `ktema-corpus-hub` Cloudflare Pages projects.

The publish path needs two repository secrets on this repository: `CORPUS_READ_TOKEN`
(read `ktema-systems/ktema` and its release assets) and `CORPUS_HUB_TOKEN` (write
`ktema-systems/corpus-board`). One token with both permissions may be used for either.

The ktema workflow dispatches this one with the ktema commit after a corpus push or a daemon
release. `./run.sh --deploy` runs the same vacuum, record, verification, and publish steps
from a local checkout: with a ktema checkout it vacuums and records; without one it takes
the published export (resolving corpus-board main at its commit unless `CORPUS_URL` names
one), then uploads the same three build trees to the same Cloudflare Pages projects.

## Layout

| path | what |
|---|---|
| `home/` | the company site: pages, one component per section, `config.ts` |
| `demo/` | the demonstration center: pages, `kinds/`, `posts/`, `data/` |
| `blog/` | the blog: Markdown posts under `src/posts/`, one list and one page |
| `lib/` | the palette, the type stacks, and the bar and reader the hub and the blog share |
| `packages/astro-llms/` | the text of every page, at `/llms.txt` and `<path>/index.md` |
| `tools/demo.mjs` | the command that runs the center beside a cockpit |
| `tools/corpus/vacuum.mjs` | the single corpus vacuum: daemon, export, hub record, and take |
| `.github/workflows/ci.yml` | the verification and publish pipeline for the homepage, blog, and corpus hub |

Each site has its own `astro.config` and `public/`. Styles the sites share live in
`lib/styles/`; the bar and the Markdown reader the hub and the blog share live in
`lib/site/`. Anything one site's components share lives in its own sheet.

## The center's documents

A page is a Markdown file under `demo/src/posts` with a YAML header:

```
---
title: One record set, two readers, one power cut
description: The line the grid draws under the title.
date: "2026-11-17"          # a note carries one
ktma:
  kind: video               # recorded: live, video, document, runs, bench, device, package
  # demonstration: /witness # a note instead, linked from that page
  # neither kind nor demonstration: a planned surface, with the brief in the body
  order: 1                  # where the grid draws it
  line: second-reader       # the roadmap line it belongs to
  products: [Ktema]
  platforms: [bare-metal, fpga]
  claim: The sentence the page proves.   # the register calls this a statement
  source: https://…         # where the recording, the application or the document lives
  poster: /proofs/x.jpg
  facts: [{ label: Records written, value: 72 }]
---

## A heading

Markdown, with HTML wherever a page needs a figure or a table.
```

A run is its own document under `demo/src/posts/runs/`, drawn at `/runs/<id>`.
A note is drawn at `/notes/<id>` and linked from the page it names.

A document that does not fit never stops the build. `lib/site/documents.ts` repairs
what it can (a missing title is the file name, a missing description the first line
of the body), leaves out what it cannot draw, and prints the file path once.
`demo/src/data/documents.ts` adds the `ktma` header and the platform vocabulary on
top of that reader. In `demo/src/data/`, only `source.ts` imports Astro; the rest
takes plain entries, so another build can draw the center from the same files.

## The blog's documents

A post is a Markdown file under `blog/src/posts` with a title, a description and a
day:

```
---
title: A page is a file
description: One line for the list.
date: 2026-12-03
---

## A heading

Markdown.
```

The blog reads its posts through the same `lib/site/documents.ts` the hub uses, and
it draws them with the same bar and the same reading styles from `lib/`. A post
that does not fit is repaired or left out the same way a hub document is. The list
is ordered by day, newest first.

The blog is checked on every change and published by the CI workflow to the
`ktema-blog` Cloudflare Pages project. The project and `blog.ktema.systems` are set
up in Cloudflare.

## Addresses

`https://ktema.systems`, `https://hub.ktema.systems` and
`https://blog.ktema.systems`, each declared in its own config. Every build writes a
sitemap, a markdown version of each page at `<path>/index.md`, and an index at
`/llms.txt`. The company site and the hub carry a social card, `og.png`, 1200 by
630, captured from the built page at that viewport; the blog names the company's.
