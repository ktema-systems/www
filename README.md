# www

The Ktema Systems site. Four surfaces in one repository, aligned with their subdomains:

| surface | directory | domain |
|---|---|---|
| home | `home/` | `ktema.systems` |
| hub | `hub/` | `hub.ktema.systems` |
| space | `space/` | `space.ktema.systems` |
| blog | `blog/` | `blog.ktema.systems` |

All four produce static output.

## Run

```sh
npm install
(cd space && npm install)

./run.sh           # build Space, serve all four from the committed corpus snapshot
./run.sh --sync    # sync the corpus snapshot and regenerate Space, no servers
./run.sh --verify  # test, type-check, and build all four, publish nothing
./run.sh --deploy  # verify, build, and publish all four
./run.sh --home    # serve home only
./run.sh --blog    # serve blog only
```

`./run.sh --sync` runs the corpus sync from the sibling `ktema` checkout (`KTEMA_DIR`, default `../ktema`; `CORPUS_SOURCE` names an export instead), and refuses a checkout with tracked changes. `./run.sh`, `--home`, and `--blog` read the committed snapshot and write nothing to the sibling checkout. `--verify` is the CI gate, and `--deploy` runs that gate before publishing and requires a clean working tree.

Individual scripts, one per line:

```sh
npm run dev:home
npm run dev:hub
npm run dev:blog
npm run build:home
npm run build:hub
npm run build:blog
npm run check:home
npm run check:hub
npm run check:blog
npm run space:build
npm run space:test
npm run test:hub
npm run test:packages
npm run corpus:sync
npm run corpus:check
npm run hooks:install
npm run intents:sync
npm run space:sync
npm run version:sync
npm run package:sync
npm run published:sync
```

Outputs are `dist/` for home, `hub-dist/` for hub, `blog-dist/` for blog, and `space/dist/` for Space.

The repository ships a tracked pre-push hook in `.githooks/pre-push`; `npm run hooks:install` points Git at it. The hook refuses a push while tracked changes are uncommitted, then runs `npm run corpus:check`, so a stale snapshot or Space board fails before CI.

## Corpus snapshot

`ktema` owns the volume, assembly, and export. This repository owns the view and reads a committed snapshot. A sync collects the intent inventory from the documents under `hub/src/further` into `ktema/corpus/intents.json`, runs `ktema`'s export, verifies its digest, copies `corpus.json` into `hub/src/data/`, and regenerates Space from that snapshot and the documents under `hub/src/`. Presentation declarations (`collections.json`), the release bundle snapshot (`package-bundle.json`), and the published media manifest (`published.json`) live here.

`npm run corpus:check` verifies the committed snapshot, rejects a revision exported from a dirty `ktema` tree, checks that the snapshot intent inventory matches the documents under `hub/src/further`, and checks Space's generated files. `npm run intents:sync` refreshes that inventory from the documents and regenerates Space without a full export, and `npm run space:sync` regenerates Space from the committed snapshot and documents. Local builds and CI read those same bytes, and CI checks out no product repository. The release page's version is the core identity from `ktema`'s `scripts/core-digest.py`; `npm run version:sync` refreshes it in the snapshot and Space without a full export, and `./run.sh --sync` applies it after the export. `npm run package:sync` refreshes the release bundle snapshot from `ktema/dist`, and `npm run published:sync` refreshes the media manifest from the product checkout's `corpus/out`; both run on their own so a sync never changes bytes that CI cannot reproduce.

While the hub dev server runs, `hub/corpus-watch.mjs` watches the `ktema` corpus declarations, `corpus/vol`, and `corpus/assembly`. On a change it runs the export, refreshes the snapshot and Space sources, rebuilds Space, and reloads the page. Documents under `hub/src/posts`, `hub/src/local`, `hub/src/further`, and `blog/src/posts` are Astro content and reload natively.

## Publishing

`.github/workflows/ci.yml` runs `./run.sh --verify`, uploads the four build trees, and publishes them to the `ktema-www`, `ktema-blog`, `ktema-corpus-hub`, and `ktema-corpus-viewer` Cloudflare Pages projects. The publish jobs need `CF_PAGES_DEPLOY` and `CF_ACCOUNT_ID`.

## Layout

| path | what |
|---|---|
| `home/` | company site: `src/pages`, `src/components`, `src/config.ts`, `astro.config.ts`, `public/` |
| `hub/` | corpus hub: pages, `kinds/`, `posts/`, `further/`, `local/`, `data/`, `public/` |
| `space/` | Space viewer: React app, `tools/`, generated `projects/corpus-*` |
| `blog/` | blog: `src/posts/`, one list and one page |
| `lib/` | shared styles (`styles/`) and shared site UI (`site/`) |
| `packages/astro-llms/` | `/llms.txt` and `<path>/index.md` generation |
| `tools/` | `site.mjs` snapshot commands and `package.mjs` release bundle reader |
| `tsconfig.base.json` | shared strict TypeScript base |
| `.github/workflows/ci.yml` | verification and publish pipeline |

Each site has its own `astro.config` and `public/`.

## Documents

Recorded hub pages are Markdown under `hub/src/posts`; local pages live under `hub/src/local`; planned demonstrations live under `hub/src/further` and use the page body as their brief. A page carries a `ktma` frontmatter block with its kind, order, line, products, platforms, claim, source, and poster. Runs live under `hub/src/posts/runs/` and open at `/runs/<id>`; notes open at `/notes/<id>`. A planned demonstration opens at `/<id>` from `hub/src/further/<id>.md` and moves to `hub/src/posts/<id>.md` at the same address once a take is recorded.

Blog posts are Markdown under `blog/src/posts` with `title`, `description`, and `date`.

Both use `lib/site/documents.ts`, which repairs a missing title or description, omits what it cannot draw, and prints the file path once. `hub/src/data/documents.ts` adds the `ktma` fields.

## Addresses

Each surface declares its domain in its config. Every build writes a sitemap, a markdown version of each page at `<path>/index.md`, and `/llms.txt`. Home and hub carry `og.png` at 1200 by 630.
