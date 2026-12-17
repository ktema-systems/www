# Space

The Ktema Systems corpus as a read-only board. It runs Delta's demonstration entry over the frame's
`offTheShelf` host: no shell, no connect form, no volume, and no daemon.

## Data

The viewer reads the site's committed snapshot at `../hub/src/data/corpus.json`, which carries the
records and the intent inventory, and the site's documents under `../hub/src/posts` and
`../hub/src/further`. Two trees here are generated from them:

- `corpus/index.json` and `src/corpus/docs.json`, the lists the board and the docs reading draw
  from;
- `projects/corpus-demo/`, `projects/corpus-bench/`, `projects/corpus-verify/`,
  `projects/corpus.board.json`, and `projects/corpus.json`, the three blackboards and the board that
  names them.

```sh
npm run corpus        # regenerate the lists, project folders, and board from the snapshot
npm run corpus:check  # fail when what is committed is not what the snapshot and documents say
```

`../run.sh --sync` runs ktema's export, writes the snapshot, and then runs `npm run corpus` here.
`npm run corpus:check` needs no external checkout, so CI runs it before a build.

## Build

```sh
npm install                # pulls the skene frame from ../../skene
npm run typecheck
npm run build              # writes dist/
npm test
```

The site repository's CI builds this viewer from the committed snapshot and publishes `dist/`
to the `ktema-corpus-viewer` Cloudflare Pages project (`space.ktema.systems`). Local previews build
the same files from the same snapshot.

## Layout

| path | holds |
|---|---|
| `src/demo/` | the read-only entry and brand |
| `src/docs/`, `src/record/`, `src/figures/`, `src/pagekind/` | the readings and panels Space draws with |
| `src/corpus/docs.json` | the fallback document list generated from the site documents |
| `tools/` | the corpus list, board, and frame commands |
| `projects/corpus-*` | the generated blackboard projects and board |
