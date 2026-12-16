# www

The Ktema Systems site. Four surfaces in one repository, aligned with their subdomains:

| surface | directory | domain |
|---|---|---|
| home | `home/` | `ktema.systems` |
| hub | `hub/` | `hub.ktema.systems` |
| space | `space/` | `space.ktema.systems` |
| blog | `blog/` | `blog.ktema.systems` |

The three Astro sites and the Space viewer produce static output.

## Run

```sh
npm install
(cd space && npm install)

./run.sh           # sync the corpus, build Space, serve all four
./run.sh --sync    # sync the corpus only, no servers
./run.sh --verify  # test, type-check, and build all four, no publish
./run.sh --deploy  # verify, build, and publish all four
./run.sh --home    # serve home only
./run.sh --blog    # serve blog only
```

`./run.sh` and `./run.sh --sync` both run the corpus sync from the sibling `ktema` checkout. A
plain run continues to serve; `--sync` exits after the sync. `--verify` is the CI gate, and
`--deploy` runs that gate before publishing.

```sh
npm run dev:home    dev:hub    dev:blog
npm run build:home  check:home
npm run build:hub   check:hub   test:hub
npm run build:blog  check:blog
npm run space:build space:test
npm run corpus:sync corpus:check
npm run test:packages
```

Outputs are `dist/` for home, `hub-dist/` for hub, `blog-dist/` for blog, and `space/dist/` for
Space.

## Corpus snapshot

`ktema` owns the volume, assembly, and export. This repository owns the view and reads a committed
snapshot. A sync runs `ktema`'s export (`KTEMA_DIR`, default `../ktema`; `CORPUS_SOURCE` names an
export instead), verifies its digest, copies `corpus.json` and `index.json` into `hub/src/data/`,
and regenerates Space from that snapshot and the documents under `hub/src/posts`.

`npm run corpus:check` verifies the committed snapshot and Space's generated files. Local builds and
CI read those same bytes, and CI checks out no product repository.

While the hub dev server runs, the Astro integration in `hub/corpus-watch.mjs` watches the `ktema`
corpus declarations, `corpus/vol`, and `corpus/assembly`. On a change it runs the export and
`tools/site.mjs take`, refreshes Astro content, and reloads the page. Documents under
`hub/src/posts` and `blog/src/posts` are Astro content and reload natively.

## Publishing

`.github/workflows/ci.yml` runs `./run.sh --verify`, uploads the four build trees, and publishes
them to the `ktema-www`, `ktema-blog`, `ktema-corpus-hub`, and `ktema-corpus-viewer` Cloudflare
Pages projects. The publish jobs need `CF_PAGES_DEPLOY` and `CF_ACCOUNT_ID`.

## Layout

| path | what |
|---|---|
| `home/` | company site: `src/pages`, `src/components`, `src/config.ts`, `astro.config.ts`, `public/` |
| `hub/` | corpus hub: pages, `kinds/`, `posts/`, `data/`, `public/` |
| `space/` | Space viewer: React app, `tools/`, generated `projects/corpus-*` |
| `blog/` | blog: `src/posts/`, one list and one page |
| `lib/` | shared styles (`styles/`) and shared site UI (`site/`) |
| `packages/astro-llms/` | `/llms.txt` and `<path>/index.md` generation |
| `tools/site.mjs` | snapshot sync, check, build, and publish commands |
| `tsconfig.base.json` | shared strict TypeScript base |
| `.github/workflows/ci.yml` | verification and publish pipeline |

Each site has its own `astro.config` and `public/`.

## Documents

Hub pages are Markdown under `hub/src/posts`. A page carries a `ktma` frontmatter block with its
kind, order, line, products, platforms, claim, source, and poster. Runs live under
`hub/src/posts/runs/` and open at `/runs/<id>`; notes open at `/notes/<id>`; planned surfaces use
the page body as their brief.

Blog posts are Markdown under `blog/src/posts` with `title`, `description`, and `date`.

Both use `lib/site/documents.ts`, which repairs a missing title or description, omits what it
cannot draw, and prints the file path once. `hub/src/data/documents.ts` adds the `ktma` fields.

## Addresses

Each surface declares its domain in its config. Every build writes a sitemap, a markdown version of
each page at `<path>/index.md`, and `/llms.txt`. Home and hub carry `og.png` at 1200 by 630.
