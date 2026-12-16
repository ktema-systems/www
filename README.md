# www

The Ktema Systems site. Four surfaces in one repository aligned with their subdomains: `home/` is
`ktema.systems`, `hub/` is `hub.ktema.systems`, `space/` is `space.ktema.systems`, and `blog/` is
`blog.ktema.systems`. Static output for the Astro sites and the Space viewer.

## Run

```
npm install
(cd space && npm install)
npm run dev:home     # home
npm run dev:hub      # hub
npm run dev:blog     # blog
npm run build:home   # home into dist/
npm run check:home   # type-check the home
npm run build:hub    # hub into hub-dist/
npm run check:hub    # type-check the hub
npm run build:blog   # blog into blog-dist/
npm run check:blog   # type-check and build the blog
npm run space:build  # Space into space/dist/
npm run test:packages
npm run space:test
npm run test:hub
```

`./run.sh` syncs the corpus snapshot from the sibling ktema checkout and serves home, hub, Space,
and blog. `./run.sh --sync` runs that sync without starting servers. `./run.sh --home` and
`./run.sh --blog` serve one surface each. `./run.sh --verify` runs the full verification and builds
all four surfaces; `./run.sh --deploy` runs that same gate and publishes all four surfaces from the
committed snapshot.

## Corpus snapshot

The corpus is Ktema's, and `ktema` owns the volume, assembly, and export. This repository owns the
view, and the view reads a committed snapshot:

```
./run.sh --sync
```

runs the sibling ktema checkout's export (`KTEMA_DIR`, default `../ktema`); a plain `./run.sh` runs
the same sync before serving. The sync verifies the export's
digest, copies `corpus.json` and `index.json` into `hub/src/data/`, and regenerates Space's list,
documents, and boards from that snapshot and this repository's documents under `hub/src/posts`.
`CORPUS_SOURCE` names an export directory instead of running ktema's export.

The committed files are the bytes every build reads, locally and in CI, so a preview and the
deployed site are the same. A change to the documents under `hub/src/posts` needs no corpus sync
and never runs a daemon. `npm run corpus:check` verifies the snapshot's digest and that Space's
generated files match it. While the hub dev server runs, its Astro integration watches the sibling
ktema corpus declarations and volume (`KTEMA_DIR`), and re-exports and takes them into the snapshot
when they change.

Nothing here checks out a product repository on a CI run, and there is no central corpus
repository: `ktema` pushes its own corpus, and this repository pushes its own snapshot and build.

## Publishing

`.github/workflows/ci.yml` verifies the snapshot, builds home, blog, hub, and Space, and publishes
the verified build trees to the `ktema-www`, `ktema-blog`, `ktema-corpus-hub`, and
`ktema-corpus-viewer` Cloudflare Pages projects.

The publish path needs the Cloudflare Pages credentials on this repository (`CF_PAGES_DEPLOY` and
`CF_ACCOUNT_ID`); no product token is held here. `./run.sh --deploy` runs the same verification and
publish pipeline from a local checkout.

## Layout

| path | what |
|---|---|
| `home/` | the company site (`ktema.systems`): `src/pages`, `src/components`, `src/config.ts`, `astro.config.ts`, `public/` |
| `hub/` | the corpus hub (`hub.ktema.systems`): pages, `kinds/`, `posts/`, `data/` |
| `space/` | Space (`space.ktema.systems`): the read-only viewer over the corpus board |
| `blog/` | the blog (`blog.ktema.systems`): Markdown posts under `src/posts/`, one list and one page |
| `lib/` | the palette, the type stacks, and the bar and reader the hub and the blog share |
| `tsconfig.base.json` | the shared strict TypeScript base each surface extends |
| `packages/astro-llms/` | the text of every page, at `/llms.txt` and `<path>/index.md` |
| `tools/site.mjs` | sync, check, build, and publish commands for the snapshot, hub, and Space |
| `.github/workflows/ci.yml` | the verification and publish pipeline for the four surfaces |

Each site has its own `astro.config` and `public/`. Styles the sites share live in
`lib/styles/`; the bar and the Markdown reader the hub and the blog share live in `lib/site/`.
Anything one site's components share lives in its own sheet.

## The hub's documents

A page is a Markdown file under `hub/src/posts` with a YAML header:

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

A run is its own document under `hub/src/posts/runs/`, drawn at `/runs/<id>`.
A note is drawn at `/notes/<id>` and linked from the page it names.

A document that does not fit never stops the build. `lib/site/documents.ts` repairs
what it can (a missing title is the file name, a missing description the first line
of the body), leaves out what it cannot draw, and prints the file path once.
`hub/src/data/documents.ts` adds the `ktma` header and the platform vocabulary on
top of that reader. In `hub/src/data/`, only `source.ts` imports Astro; the rest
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

`https://ktema.systems`, `https://hub.ktema.systems`, `https://space.ktema.systems`, and
`https://blog.ktema.systems`, each declared in its own config. Every build writes a sitemap, a
markdown version of each page at `<path>/index.md`, and an index at `/llms.txt`. The company site
and the hub carry a social card, `og.png`, 1200 by 630, captured from the built page at that
viewport; the blog names the company's.
