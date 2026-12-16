# The pitch demonstration

The product's shell, with the work in the main area: the space's intents and its record in a rail on the
left, the space itself in the middle, and the column on the right holding the shell read as a disc, the
projects the board holds, the people named with the space and the devices in it. That is the shape a
coding agent's window has, with the history and the context where the editor used to be.

The pitch's own picture, as one frame: a machine that noticed something, work it declared, the agent
that took it, and the record that holds all three.

| Region | What it says |
|---|---|
| Intents (rail) | the work the space's record has declared, as the queue it is, one row an intent: what it asked for, who declared it, who claimed it, and whether the fact it produced has arrived. Its three states are what a queue does, open while nobody has claimed it, claimed while its fact is not in the record, and closed once that fact is there. This is where the space's many-to-many is read: one participant declares work another may claim, and claiming is how a person comes into the space |
| Records (rail) | the record as it arrives, newest last, in the lower half of the column: a row a record, in the colour of its kind. The row a pick landed on is where the pick is opened. It hands off to the Records page rather than growing to hold the whole account |
| the project | the title its own record carries, and the state its bundle declares, in the bar over the space. The kinds of resource the bundle is made of are not listed on the screen: they describe how the board is assembled rather than what the space holds |
| the board | the cockpit: the pilot stands at the centre of a shell and the space is drawn around the forward view, so every unit is in the frame at once. The place is a floor around the pilot rather than a shell of one radius: the far side of it is further away as well as higher, so a mark on the far side is smaller and drawn lighter than a near one, which is the depth. The place is fitted to the frame's own field, so a wide window and a narrow one both hold the space rather than leaving it a band down the middle. Every unit has a store of its own and a record is written into the store of the unit that wrote it: that is why a record stands over its writer and travels nowhere, and the roster is where a unit's store is opened. What stands at the middle is the space's stores composed into one record a reader can ask, drawn in the storage's accent and named by what the place declares it is. Nothing is drawn from a unit to it: every unit keeps its own store, and the middle is those stores read together, which is a query and not a topology, and the label carries no sentence about the picture because a sentence about a picture takes the room of the picture. A unit is a small bright point, in the colour of the last record it wrote, so a mark on the board that stands for a record reads as that record's kind; a unit that has written nothing is dim, and what a unit is the name beside it says. A unit that is still writing pulses. A picked unit draws the places the place has stood it as its path, and a unit that moved draws its last step. Each unit's name is drawn where its mark projects, and the name is a way to pick the unit. The camera is held still, because the board is a place to look at and a turn would be an animation nobody asked for |
| the transport | the run as one track and the controls under it. The track is a tick for every record the feed has delivered in the colour of its kind, a divider where a scene starts, and a playhead where the frame stands: step a record either way, press the track anywhere to jump there, or drag the playhead. The controls are the two steps, the play button in the middle, and Latest. Nothing plays by itself: the cursor rests on the newest record, play walks it forward from wherever it stands, and Latest puts it back on the newest and hands it to the feed. The same run can be split into one row per writer from the header, and a project with more than one campaign draws its runs as a coloured branch strip above the track. The axes are a projection and time is one of them: `docs/ideas/timeline.md` |
| the trace | the work as one line: the fact it started from, what bounded it and the layer that set the bound, the declaration, who took it, the fact it produced. A step is reached when its key has arrived rather than when its object was delivered, because the chain is read out of the file and the feed's records are rebuilt from the wire |
| the record panel | the row of the feed a pick landed on, opened in place. A participant opens its own fields, where the place stands it and what it can be asked to do, and saving them is a change applied from the record the branch is taken at; a record opens the envelope the format gives it. A pick with no row of its own, which is a participant that has written nothing, opens under the list instead. The record and its envelope are one row in one place. How to read it is behind the (i) beside its name rather than written under it |
| Records (page) | the whole account, reached from the rail by the maximise button. Asking for all of it hides the rail's own half rather than showing the same feed twice |
| the envelope | the fields the format gives a record: `kind`, `origin`, payload size, and for a declaration `from_facts`, `worker` and `to_fact_id` |
| the act | the record that is picked and the two directions it runs in: what it came from, and what it led to. Every neighbour is a jump, so the chain is walkable from anywhere in it, and a neighbour the frame has not reached is marked rather than hidden |
| the account | every record read backwards by default, because the back of a run is the last thing that happened, with a toggle for the order it was written in |
| the space panel | the space at every scale. The shell as a disc at the top, filling the column it is given: the disc is drawn to cover the whole box, so the far caps of the shell fall outside and the band across the middle, which is where every patch and every mark stands, is what is kept, and the box's sides are never left empty. Nothing on the disc is named: a name at the size of a patch is unreadable and wider than the ground under it, so the disc says where, with the glyphs the lists also use, and the lists under it say what. Every project's patch is drawn as the ground it takes and the region the frame holds is painted over it: a drag on the disc turns the space it is drawn from. The projects under it, one line apiece, each named by its own record and each in the state its bundle declares; choosing one makes its patch the bright one. Then the people named with the space, who are a section rather than marks because a person is not a thing in the room. Then the devices in it, read whole: a bright mark for the state, a glyph for what it is, where the place stands it, how many records its own store holds and what it can be asked to do. Finally what the space is, which is the standing answer while nothing in it is picked: the project, how many records and agents it holds, the clock it runs on and what to do next. State is the one reading the panel carries at full chroma |

There are four kinds of record and each has one colour, the same one wherever it is drawn: a fact is
steel blue, a declaration of work is indigo, what bounded it is bronze, and the act that took it is a
muted green. A
kind is read from its colour, not from its size, so the four are peers: a stream row's tag, a trace
chip, a board record, the envelope's head and the map's own marks are the same four colours, and a
claim, which writes no record, is drawn on the taker rather than at a point of its own.

A unit's glyph is what the demonstration's place names for it, drawn as SVG rather than as a
character: a character is whatever the system's font does with it, and a row of them reads as
another product's emoji row. The set is a space's kinds, so a machine, a conveyor, a camera, a console,
a pump, a sensor, a wheel, a drone, a station, a historian and a person each read as what they are. An
entity the place names nothing for falls back to the direction the record puts it in, which is the
only distinction the model has.

There is no control panel. An operations view answers "who is doing what" from the record rather than
from a row of switches, and the record is what there is to move through.

The transport is the run itself, not a view switch: the playhead can be dragged anywhere in the record
and the board, the trace, the map and the feed all read that one cursor, so a frame is one place in
the run rather than four that happen to agree. Nothing plays by itself: the cursor rests on the newest
record and follows the feed, the play button walks it forward a record at a time from wherever it
stands, and Latest puts it back on the newest. The arrow keys walk it, which is the one control a
player is expected to have without being looked for. Seeking stops the following and the playing,
because a feed that is still arriving would otherwise walk the playhead back to the end while it is
being dragged.

The bar shows the ways out of where you are and not a row of four names. The space is the work and the
other views are leaves: from the space, Graph and Records, and from any of them, Space. The space is
addressed as `/space` rather than `/play`, because the space is what is on it and `Play` names a
control the transport already has. The act is reached from a record and not from the bar, so the bar
never offers a view that has nothing to show.

The Ktema mark is the storage's own, the same drawing the site's tab carries, and it stands where the
board says what the middle is: beside the composition's name, which is the space's stores read
together. It is not on every name, because every unit has a store of its own and a mark on each of them
would say the same thing a dozen times, and the graph draws no store node for it to stand on: what each
participant's own store holds is a count on that participant's own node.

Every space has a person in charge and two on the team, drawn with the same glyph set as the machines
and titled where the space names them. They are named with the space and stand in it only once they have
intervened, which is claiming work: a person is not a thing in the room the pilot is looking at, so a
person who is only watching is read in the room's own section and stands on no board. The field is the
case that shows both: its work is claimed by the farmer, a person the place gives no title, so a person is
in that space and in no other, and the room says so.

A record is named by the reader rather than by the engine: the key is the name the record was written
under, or its origin and the position of its reading. The engine derives a record's own address from the
payload, the origin and the creator, and nothing outside the engine can recompute that, so the key is
what an address carries when a frame names one, and it is why a pick survives a frame.

## The stack

The dashboard is the production wireframe, so it is built the way the product is. One page with a
script inside it was the earlier shape and it stopped being enough once the views, the stream and the
board arrived; what replaced it is the ordinary stack for this kind of surface.

| Concern | What |
|---|---|
| shell | the app's own window (Tauri) |
| build | vite |
| language | TypeScript, React |
| styling | Tailwind, shadcn/ui, dark only |
| state | zustand, one store a subject |
| records | a WebSocket, never a poll |
| board | `@react-three/fiber` |
| graph | `@xyflow/react` laid out by dagre |
| views | the router: `/space`, `/graph`, `/records`, `/act` |

The records are read from a stream, and the mock server replays a project's own scenario over a
socket, so the records on the wire are the records the engine writes. What is mocked is the transport
and the clock. The store the dashboard holds is the same shape the readers derive from a file, so a
deployment replaces `lib/ktema-client.ts` and nothing above it changes.

## The projects

One app, one record model, and as many contexts over it as the board holds. Nothing here is a
scenario list the app keeps: a project is its bundle, and its name is the one its own record carries,
so the projects list in the space panel is a list of reads rather than a list of labels kept in step
with anything.

| Project | What its record carries | Who writes it | Who takes the work |
|---|---|---|---|
| `drive` | a servo drive feels itself fail and declares a bearing change | four drives, four conveyors, three cameras, two consoles, two historians and three maintenance robots | a maintenance agent, another machine |
| `pump` | a pump recognises a glucose slope and declares a smaller dose | three pumps, three monitors, a patch sensor and the clinic's two consoles | the pump itself |
| `ecu` | an ABS controller records the last second and nothing else | four wheels, two brake controllers, two sensors, and the auditor's console | nobody: this record only observes, and the app draws no chain for it |
| `drone` | a drone loses its link, decides, and declares a return | a flight of eighteen drones, three ground stations, and nine robots on the ground line | the drone itself, with no link to ask |
| `field` | a soil sensor finds salinity following the pump and declares a shorter run | four sensors, three irrigation pumps and a weather station | a person, the farmer |

Each project is in its own state and the projects list says which: the drive and the drone are running,
the pump and the field are idle, and the ECU is offline, because it was read after the fact and is not
connected to anything.

The five above are the ones this page describes. The board holds ten, the demonstration opens on the drive, and the rest
are the same shape under their own vocabulary.

That spread is the point. The shape is the same in all ten: a device observes, something bounded the
judgement, work is declared from an observation, somebody takes it and writes their own record, and
the result is a fact the declaration reaches. Whether the taker is another machine, the device
itself, or a person changes one name, and how many writers a space has changes the picture and not the
shape. A hint's writer is the one name the file does not give: it is the environment the work ran
under rather than any entity's record, so what a row can say about a hint's author is the layer that set
the bounds, which is the policy layer the run ran under. That is the one reading with no participant to
name, and it is named in one place so the feed and the envelope cannot disagree about it.

Each space declares more than one piece of work, because a queue of one row is a queue with nothing in
it to read: the drive declares a repair a robot has taken and is still doing, one nobody has, and one
that is closed, and its panel says which is which. The ECU is the row that declares none, and that is
what its row is the contrast for.

### What a project is

A project is one folder holding the bundle of resources that make up one context, plus the runs that
bundle names. Every resource is read by the kind it declares, which is what
`@ssccsorg/skene-frame/lib/project` is:

```json
{
  "id": "drive",
  "resources": [
    { "kind": "record", "at": "projects/drive/drive.txt" },
    { "kind": "clock", "at": { "record": "the shift, day 0", "notice": "03:14, day 0" } },
    { "kind": "place", "at": { "view": [0, 0, 520, 176], "areas": [], "units": {} } }
  ]
}
```

The `record` is the work, in the language the engine runs. The `clock` and the `place` are the
demonstration's reading of it, which is why they are in the bundle and why the notes say so. A
`campaigns` resource is a list of missions, each with a start, an end, and objectives
whose conditions the HUD reads at the cursor (`docs/ideas/campaign.md`). A campaign may name a `record`,
which is the run it is read over; naming none reads the project's own, so a project holds as many runs as
its campaigns name. A project that omits it is a space rather than a mission, which is what the drive
declares. The kinds are a reader each rather than
a taxonomy: a bundle that holds a storage served over MCP, or another project, is a reader this file
gains, and a resource of a kind with no reader is refused by name rather than dropped, because a project
read as less than it is would render wrong and say nothing.

That refusal is also the recursion. A resource of kind `project` holds another project whole, with
everything that one holds, so a device, a storage or a space can be a resource of a space without any
of them becoming a kind of participant to make it work. This board declares none, because no scenario
here declares one; the shapes that would are device bridges and the boards they attach to.

The records are real: each is a file `ktema-sim` runs, and each run is green.

```
ktema-sim apps/delta/projects/drive/drive.txt /tmp/v --reset
```

### One folder, one project

`projects/<name>/` is the whole of a project: `project.json` is its entry, its runs sit beside it, and
a tool that rehearses its own scenario sits in its `tools/`. The folder is named for the subject and the
`id` is the name the board and the address carry, which is why `projects/game/` holds `game` and its rail
entry reads the record's own title.

The app does not read the folders. `projects/board.json` names the order and `npm run board` assembles
`projects.json`, the board the frame reads, so adding a project is one folder and one line. A folder
no order names, an order entry with no folder, and a board that no longer matches the folders are each
a failure rather than a project that quietly disappears from the panel.

The reason the folders are the source is export: Delta is one deployment over projects that do not
depend on one another, so any folder can leave for another repository without the board being rebuilt
by hand first, and one project's tooling never lands in the app's `tools/`.

A set is a selection of those folders. `projects/<name>.board.json` names the order, the name the build
by, and the words it calls its own things by, and `npm run board -- --set <name>` assembles it into
`projects/<name>.json`. The words arrive through the brand, so a set is a different reading of this
application rather than a second one: the corpus draws the same panel of subjects where the exhibition
draws machines, and its own build says so without any source of this app changing.

## The corpus

The `corpus` set is not written here. Its subjects, its documents, and the runs a measurement
draws come from the site's committed snapshot at `../demo/src/data/corpus.json` and the site's
documents under `../demo/src/posts`. Two folders of this tree are generated from them:

- `corpus/index.json` and `src/corpus/docs.json`, the list the board draws by
- `projects/corpus-*`, the three blackboards and the board that names them

`npm run corpus` reads the snapshot (or `CORPUS_SOURCE`), and writes both. The site's
`npm run corpus:sync` runs ktema's export, copies it into the snapshot, and then calls this.
`npm run corpus:check` answers whether what is committed is what the snapshot and documents say;
it needs no external checkout, so CI runs it before a build.

## What is real here, and what is simulated

The record is real. Each project's run file is written in the language `ktema-sim` runs, and that is
the only place a project's facts live. This page does not model the work; it reads the file the engine
executes.

```
ktema-sim apps/delta/projects/drive/drive.txt /tmp/drive-volume --reset
```

That run is green, and it leaves a real volume on the medium: `facts/f_<coordinate>.fact`,
`intents/i_<coordinate>.intent`, `hints/h_<coordinate>.hint`, and the `blob` and `format` keys a
volume carries. The same file runs on riscv32imac with no operating system at all.

What is simulated is the hardware and the place, not the record. There is no MCU, no servo drive and
no maintenance agent in the picture; everything else, including the record's shape, is the engine's.

Movement is read in the SpiderPi Pro's own vocabulary. A command may declare its order (`Move`,
`RunAction`, `Stand`), and the room walks its pose by that order. The room does not drive a robot: what
reaches one is `klet device control`, which is the single writer to a device and the one place its
protocol is named. The distance is nominal: the robot exposes no odometry, so
`projects/spiderwing/tools/spiderpi.ts`, the SpiderWing project's own rehearsal, carries the stride
until an odometry or AprilTag source replaces it.

The console's line to the project is the coordinator. A line such as `drive the rover up the service
lane, walk the hexapod along the array, and map the array with the drone` is read for the units it names
and the verbs their own command tables answer, and the room runs those turns at once. The plan is a
fact of its own (`game/plan`), so the record says what was read out of the sentence before the devices
answer. The coordinator is deterministic; it is not a model. The drone carries an `array-map` view with
`scope: place`: it opens on the shell as a window like its footage, shows every unit, and its corner
grip sizes it. `/map` is the same ground read whole.

## Running it

```
cd apps/delta
npm install
npm run mock     # the record stream, ws://127.0.0.1:8790
npm run dev      # the dashboard, http://127.0.0.1:5273
```

From the repository root the same four ways to run it are one flag apart:

```
bash run.sh --delta                 # the cockpit in a window
bash run.sh --delta --demo          # the demonstration, in a window
bash run.sh --delta --web           # the cockpit in a browser
bash run.sh --delta --web --demo    # the demonstration, in a browser
```

A browser run starts no stack, because a tab has no bridge to one: the sim beside it is the room, and the
demonstration reaches none at all. `--demo` is a build of the app rather than a mode, so it combines
with either place the app is drawn.

Open `http://127.0.0.1:5273/`. Space, Graph, Records and Act are the views, and the bar offers only
the ones the current view can reach. A project opens at its latest state rather than replaying itself:
the play button walks the run forward from wherever the cursor stands, and `Pause` stops it. Only a
frame that names a pace in its address watches the run arrive. A frame has an address, so a screenshot
is reproducible, and so does a project:
`http://127.0.0.1:5273/space?project=drone&at=20` opens the drone's record at its twentieth line, and
`?at=N` makes the stream deliver exactly that many records and stop.

The address carries what the screen is showing: the project, how many records, and the pace.
`?project=<id>` is the open project, `?at=<n>` is the frame, and `?pace=<ms>` is how fast a live run
arrives. A frame that names no pace asks for the run whole, because a project opens at its latest state
rather than replaying itself; only a frame that names a pace watches the run arrive.

A build is self-contained:

```
npm run build    # tsc -b && vite build, and the record files are copied into dist/
npm run preview  # serve dist/
```

After changing a project, `npm run board` reassembles the board from the folders. `npm test` fails
while the committed board is not what the folders say, so forgetting it is a failing suite rather
than a project missing from the panel.

The version beside the name is the commit the build was made from, stamped by `vite.config.ts` as the
date it landed in `yymmdd` and its own short hash, so two builds are told apart by reading the bar. A
build with no commit behind it, which is one made from a tarball, names its own with `DELTA_VERSION`.

## The demonstration build

The same application, built to a host with no stack:

```
npm run build:demo      # tsc -b && DELTA_DEMO=1 vite build, into dist-demo/
npm run preview:demo    # serve that build
./run.sh --demo-deploy  # from the repository root: build and publish to Cloudflare Pages
```

The difference is one entry. `src/demo/main.tsx` mounts the same `Frame` and the same brand over the frame's own
`offTheShelf` host, which reports no shell and declares `static: true`, and that is what tells the frame the board and
its runs are the files the build shipped. Nothing of `src/kletos` is imported, so a demonstration cannot ask for a
credential, claim an intent, or follow a feed, and the cockpit's connect string is absent from its bundle.

The page is the product's `index.html` with the entry and the title replaced at build time, by the switch in
`vite.config.ts`, so the two builds cannot drift on the document. `public/_redirects` carries the SPA fallback.

The footage is not in the bundle. `functions/media/[[path]].js` answers `/media/...` from the bucket the dev server
proxies, because a cross-origin video taints the canvas the shell samples it with, and a deployment has no dev server to
hide that behind. The function passes the range header through, so a video is fetched in the parts a player asks for.

What the screen says about itself is in `src/demo/brand.ts`. The bar carries `read-only` and no note, because the card
holds what a note cannot: what Ktema is, what Delta is over it, that Skene draws it, what a project is made of, which
fictional domains the board holds, and the one chain each of them demonstrates. The
card scrolls instead of running off a short window, which is the frame's `VersionCard` and not this deployment's.
The wide-screen requirement a phone meets is the frame's `NarrowNotice`, because the columns that do not fit are the
frame's too; the words are this deployment's.

A build made outside the development launcher asks the reader's machine for nothing. The cockpit dials the sim's
loopback address only when `tools/dev.mjs` set `DELTA_SIM`, which is what starts the sim beside the dev server; a plain
`npm run build` declares the board and its runs to be the files it shipped with, so a page opened in a browser reaches no
room and a browser shows no local-network prompt. `tools/probe-demo.mjs` prints what a running page requests, which is
how that is checked rather than assumed.

It is deployed to Cloudflare Pages as `ktema-delta-demo` and served at `delta.demo.ktema.systems`. The corpus hub is a
deployment of its own, so the two hosts are separate projects and neither publishes to the other's. `.github/workflows/ci.yml` publishes the artifact the web job built on a push to main, which
needs `CLOUDFLARE_API_TOKEN` (Pages, Edit) and `CLOUDFLARE_ACCOUNT_ID` as repository secrets. `./run.sh --demo-deploy`
is the same publish from a host where Wrangler is logged in.

A deployment is a board's. The exhibition board declares none, so it is the demonstration, which speaks for the stack:
`delta.demo.ktema.systems` is where Delta's own demonstration stands. Delta is a viewer project, and this is its own demo.

A board that is a product's surface declares its own deployment in `projects/<name>.board.json` (`deploy.project`,
`deploy.url`, `deploy.title`, and the `about` lines its card opens with), and the corpus is the case this exists for:
`Corpus Space`, at `ktema-corpus-viewer.pages.dev`. It is not a demonstration of the stack: it holds what the runs
established, read from the corpus board. `./run.sh --delta --board corpus --demo-deploy`
builds that board and publishes it there; a handed-over artifact is the demonstration's, so it is refused for any other
board.

## The frame

The surface is `@ssccsorg/skene-frame`, a package of its own repository. This deployment reaches it through a
checkout beside this one, which `tools/frame.mjs` leaves on skene's `main`:

```bash
npm ci
```

The install runs the script as its `preinstall`, so a first install clones the checkout and every later one fast-forwards
it, and the step prints the commit the build reads. `SKENE_REF` takes another branch. A checkout with uncommitted changes
is refused rather than reset.

The install packs the frame rather than linking it, which `.npmrc` asks for and which is what lets this manifest
declare only what this application imports: the frame's dependencies arrive with it and there is one React in the
tree. A copy packed from another commit is stale, so `run.sh` reinstalls when the frame has moved rather than only
when the lock has: an edit in skene reaches this application on the next run.

## Layout

| Path | What |
|---|---|
| `projects/` | the projects, one folder each: its `project.json`, the runs that entry names, and the tooling that rehearses them. This is the source |
| `projects/board.json` | the order the panel lists them in, and the note the panel opens on |
| `projects.json` | the board, assembled: each project's address and its bundle, which is its record, its state, its story clock and its place. Generated by `npm run board`, so it is never edited. The place names each unit's position, its glyph and, for a person, whether they are in charge. Nothing here names the frame |
| `tools/board.mjs` | the assembler, and its `--check`, which `tests/board.test.ts` asks |
| `public/ktema.svg` | the storage's own mark, which is also the tab's icon |
| `src/brand.tsx` | the name, the layers and the mark the frame draws, and the words the board stamps into it; the version is the build's, not this file's |
| `src/main.tsx` | one call into the frame, with this deployment's host |
| `src/styles.css` | the palette imported from the package, and the frame's own source named for Tailwind to scan |
| `src/kletos/host.ts` | the host: whether a shell is reachable, the room a project that names none is answered by, the proof that room asks for, and the connection form |
| `src/kletos/works.ts` | the shell's command surface as data: thirteen commands and four events, asked for rather than assumed |
| `src/kletos/stack-room.ts` | the room adapter: a health report as a roster, a thread as a list of messages, a pending authorization as the call a person decides |
| `src/kletos/connect.ts`, `ConnectCard.tsx`, `boot.ts`, `register.ts` | the connection the pilot proves, the form that asks for it, the work done once at mount, and the one line that registers the room |
| `tools/sim-server.ts` | any project's run, replayed over a socket, whichever folder it sits in |
| `tools/round.ts`, `tools/round-flow.ts` | a round of the stack, replayed against the board |
| `tools/probe-demo.mjs` | what a running page requests, read over the DevTools protocol |
| `tools/dev.mjs` | the launcher the cockpit is developed under |
| `tests/` | this deployment's board and its data, held to what the frame derives from them |

What left this tree for Skene: `src/lib/`, `src/stores/`, `src/hooks/`, `src/components/` and `src/views/`. The frame
draws the surface; this repository supplies a brand, a board, a host and a room.

## What the tests hold

```
npm test    # vitest
```

The frame's own rules are held in Skene, with the frame. What is held here is that this board satisfies them:
its counts, its place, its runs, its rooms, its mark, and the one project that asks for a view the frame holds
back.

- The reader derives the same fact count the engine's own `count` steps pin in the file, at every
  point the file pins one. A reader that misreads the scenario disagrees with the engine here.
- Every verb in the file is one the reader models, so a step added to the scenario and not to the
  reader fails rather than being dropped in silence.
- The declaration starts from a fact written before it and reaches a fact written after it, and the
  worker is the one the file names.
- A step shows the records up to it and nothing after it, and a cursor reveals a record at a time
  where a step reveals a scene.
- The board is the cockpit: every unit of every project projects inside the frame at every scene and
  at every size the board is drawn at, the space is spread across the frame rather than left a band, the
  composition is the middle of the frame, and the board and the map agree about across and about up. A
  unit is where the place puts it and a unit that moved draws the route it took; a record stands over the
  position of whoever wrote it, at the scene it was written in; and the frame holds no record it has
  not reached.
- The four kinds are one size and a colour each, so the colours cannot be read as a ranking, and the
  colours reach the board: the stylesheet's `oklch()` tokens are resolved before three.js is given
  them, because three leaves an oklch it cannot parse at white.
- An entity carries a glyph, drawn rather than typed: what the place names for it, and the direction
  the record puts it in when the place names nothing.
- A project is its bundle and nothing else in the declaration: its name is the one its record
  carries, so a project whose file opens with no title falls back to its address rather than to an
  invented name. A resource of a kind with no reader is refused by name, and a project with no record
  has nothing to show.
- A bundle holds another project, which is the recursion, and it resolves without a new kind of
  participant.
- A frame can be named in the address, so a screenshot is reproducible.
- The cursor rests on the newest record, holds its place when the frame is not following, and never
  moves on its own: play walks it, pause holds it, and Latest hands it back to the feed.
- A unit's state is a reading, and the agent list and the board read the same one: it wrote in the last
  quarter of the frame, it wrote before that, or it has written nothing.
- A person is named with the space and stands in it only once they have taken work, so the drive's three
  people are in the room and on no board, and the field's farmer, who took the work, is in both. A hint
  has no participant to name, so its author is the policy layer the run ran under, and a unit carries the
  places the place has stood it, which is what its movement is drawn from.
- The graph is the record model's own shape and not a picture of a store: every participant is a node,
  a participant that wrote nothing is a node with an empty store rather than a missing one, each node's
  count is the records in its own store, and no node is the place every writer runs into.

## Where the pitch's claim comes from

The record holds three kinds of record, and the difference between this and a log is the middle one. A
fact is an immutable observation. An intent declares work, and it references the facts it starts
from. A hint is a lightweight annotation. So ask, taker and outcome are one chain in the record, and
an auditor reads it without joining logs afterwards.

The page shows the envelope the format gives a record rather than a summary of it: `kind`, `origin`,
the payload size, and for a declaration `from_facts`, `worker` and `to_fact_id`. Three of the fields
in the envelope are worth knowing about:

- A claim writes no record. It is a step the declaration takes, so it appears on the timeline and not
  in the volume, and the stream says so.
- The scenario language's `intent` step names one fact it starts from, while the intent type holds a
  list. The page shows what the file says.
- The scenario language names no writer for a `hint`. The place has no position to give it either, so
  it stands at the middle of the space rather than at a unit the record does not name.

One deviation from the sketch the surface was built to. The sketch's record carries a `value` and a
`key`. The engine's record carries neither: a fact is an origin, a payload size and a time, and the
payload is the device's own opaque bytes. A value on the board would be a number the record does not
hold, so the shape here is the engine's, and what a record says is its name, its origin and its
place in the chain.
