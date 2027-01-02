# Publishing a take on the hub

A recorded take arrives as a record in `ktema`'s volume and as a cut at
`../ktema/corpus/out/demo/<package>/<stamp>/final.mp4` (or `demo.mp4`). This is the site-side
procedure that turns it into a published case: the media address, the poster, and the hub article.
The product-side steps, from claim to record and export, are `../ktema/demo/PUBLISH.md`.

Each step reads what the step before it wrote, so the order is fixed.

## The procedure

1. Upload the video to the `ktema-demo-media` bucket under the immutable key
   `demo/<demonstration id>/<stamp>.mp4`, where `<demonstration id>` is the package name and the
   `ktma.id` the article will state.

   ```sh
   npx --yes wrangler@4 r2 object put "ktema-demo-media/demo/<package>/<stamp>.mp4" \
     --file ../ktema/corpus/out/demo/<package>/<stamp>/final.mp4 \
     --content-type video/mp4 \
     --cache-control "public, max-age=31536000, immutable" \
     --remote
   curl -sSI <address> | sed -n '1p;/[Cc]ontent-[Tt]ype/p;/[Cc]ache-[Cc]ontrol/p'
   ```

   A good answer is `200 OK`, `video/mp4`, and the immutable cache control. The key is immutable:
   changed bytes go to a new stamp or a suffixed key, never over the published object. The address
   the upload prints becomes the article's `source`.

2. Render and commit the poster under `hub/public/proofs/<name>.jpg`, 1280x720, and state it in the
   article as the root-absolute path `/proofs/<name>.jpg`. Existing posters are examples rather than
   required layouts: use a 16:9 still from the take, rendered through `hub/tools/poster` on the
   shared black field, showing the subject and the moment the demo exists for. Add `src/<name>.jpg`,
   a `<name>.html` that loads it through `poster.css`, a row in the poster README, and a publish
   mapping in `poster.sh`; render with `./poster.sh --publish <name>`.

3. Write the hub article at `hub/src/posts/<slug>.md`. A planned demonstration lives at
   `hub/src/further/<slug>.md`; recording the take moves the document into `hub/src/posts`, and the
   file name keeps the same address. The next sync collects `hub/src/further` into the corpus
   intent inventory, so moving the document removes the intent and adds the record. Existing
   articles are examples, not templates: match their depth and rigor, and shape the sections around
   the demo's own subject and audience. The frontmatter holds the machine-readable case and all of
   the item's attributes, the single source the build reads:

   | Field | Holds |
   |---|---|
   | `title` | the name a reader scans for |
   | `description` | the item's summary in one or two lines: the field scenario and what the result means for a buyer; leave recording layout and production detail out |
   | `ktma.id` | the package name, which is also the record subject |
   | `ktma.line` | the property id from the corpus |
   | `ktma.order` | the position in the hub grid, lowest first; the new take takes the lowest value so it leads the Curated order (ties break by id) |
   | `ktma.kind` | `video` for a recorded take |
   | `ktma.products` | the products the demonstration is about: the capabilities its take shows |
   | `ktma.platforms` | the environments the property is checked in |
   | `ktma.surfaces`, `ktma.basis` | optional item attribute lists from the taxonomy: the integration surfaces and the basis the claim rests on |
   | `ktma.shows`, `ktma.evidence` | the value the take shows, shown first under the title; and the single take behind it |
   | `ktma.source` | the uploaded video address |
   | `ktma.poster`, `ktma.posterAlt` | the committed poster and its description |
   | `ktma.facts` | the measured facts a buyer needs, one label and value each |

   The item attributes describe the demo's subject, not a comparison target that the take happened
   to run beside it. Keep all of them in this document; the build reads them from here and never
   needs a copy from the corpus export or another data file.

   A product tag names a product the demonstration is about, so that filtering by that product
   shows a demonstration of it. A part that only appears in the take, as a reader, a bus, or a
   bench, does not earn its product's tag. Dokime is the case the rule was written for: the carrier
   and the die sit in most takes, and the tag belongs to the demonstrations about the verification
   station itself, where the reader answers on its own arithmetic, measures a fault, or refuses a
   value. The same holds for every product: the tag is the capability the take shows.

   Every page, recorded or planned, opens in the language a buyer or an authority reads first: the
   field scenario and what the result means for the operator. Technical detail follows under the
   meaning it supports. Open `ktma.shows` and the first body paragraph with the field scenario and
   what the result means for the operator or buyer. The description is the thumbnail summary, not
   a description of the video's panels: one or two lines carrying the demo's core value. Name a
   board only in the technical detail that needs it, never in the opening.

   The body is composed for the demo's attributes and audience, which includes business readers as
   well as engineers. Headings and order may vary; these sections are common, not mandatory:

   - the field need or failure the take answers, opening with the operational problem;
   - what the system gets, as outcomes a buyer of the product cares about;
   - what happens in the take as numbered steps;
   - the key quantitative comparison or measurement that makes the demo's value concrete;
   - the scope and limits, with links to related takes and specifications;
   - the questions a reader raises, including the ones a buyer asks about cost, deployment, and
     what the take does not prove.

   Write for a buyer or a reader asking what the take means for them. Put link parameters, byte
   counts, chunk counts, board names, and other bench detail in the scope or the package README
   unless the statement depends on them. A small sample size is not a selling point: state a record
   count only where the statement needs it, and leave the sample scale out of the opening, the buyer
   outcomes, the facts, and the questions.

   Every number in the body and in `facts` comes from the take's console, log, or payload; a
   business statement names the mechanism the take shows rather than a number the take did not
   measure.

4. Sync the export snapshot and verify:

   ```sh
   ./run.sh --sync
   ./run.sh --verify
   ```

   `--sync` runs the product export, writes the snapshot under `hub/src/data/`, and regenerates
   Space. `--verify` is the CI gate; CI publishes from the same committed files after a push.
   A local publish uses `./run.sh --deploy` only on an explicit request, and a local publish and a
   later push to `main` are two separate deployments.

5. Verify the published surfaces: the hub tile and the `/<slug>/` case page, `/proofs/` with the
   cells linked, `/properties/` listing the property and its case, and the site build and tests
   green.
