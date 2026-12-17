# Publishing media and the site

The corpus states what a run measured. The files a run produced are published
elsewhere, because a git repository that carried 90 MB of video and logs would
make every clone pay for what only one reader wants. The publication channel and
its manifest belong to this repository.

## Where they live

A release asset on `ktema-hub`, under the tag the manifest names:

```text
https://github.com/ktema-systems/ktema-hub/releases/download/v0/<name>
```

The name is the row's `name` in `hub/src/data/published.json`, unchanged. A
download that keeps its published name is one a reader can check against the row
without renaming it.

## The order

The manifest is what says a file exists, so it is refreshed after the file is
reachable. A row published before its file is a link a reader follows to nothing.

```sh
(cd ../ktema && ./run.sh --corpus --no-bench)   # assemble and land records, write the export
./run.sh --sync                                 # copy the export snapshot and regenerate Space
npm run published:sync                          # refresh hub/src/data/published.json from the product
./run.sh --deploy                               # verify, build, and publish the four surfaces
```

Then upload the files the manifest names, and refresh it again so its rows match
what a reader can reach. A row whose file is not published is a claim the site
cannot back.

## Uploading by hand

`gh release upload` uploads each file under the name it has on disk, so a file
that must be published under another name is copied to one before it is sent.

The rows come from `tools/published.sh`: each demo's latest cut, each bench run's
raw medium log, and a trial bundle when one is published, all found under the
product checkout's `corpus/out/`. The row's `name` is the release asset name, and
a demo's name is `<package>-<stamp>.mp4` while its cut is `final.mp4`, so copy it
to the published name before uploading:

```sh
mkdir -p .build/stage
cp ../ktema/corpus/out/demo/<package>/<stamp>/final.mp4 .build/stage/<package>-<stamp>.mp4
gh release upload v0 --repo ktema-systems/ktema-hub .build/stage/<package>-<stamp>.mp4
```

## Checking what a reader gets

A row's digest is what a reader checks a download against, so the same check is
run here after an upload. A file that fails it is a file that reached the release
under a name it does not belong to.

```sh
curl -sL -o /tmp/got https://github.com/ktema-systems/ktema-hub/releases/download/v0/<name>
shasum -a 256 /tmp/got   # compare with the row's sha256, less its sha256: prefix
```

The bundle is the one file that carries a signature. Its `SHA256SUMS.sig` is
inside the archive, and `SIGNING-KEY` states the fingerprint of the key that made
it; a recipient compares that line with the fingerprint they were given out of
band, which is what `handover.sh` prints when it records a delivery.

## What is not published

The source, the demonstration editor, the measurement harness, and the packaging
machinery. Those are what the artifacts are evidence of; the artifacts themselves
are the evidence, and a reader who holds one does not need the other to check it.
