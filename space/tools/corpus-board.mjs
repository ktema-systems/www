// Space's board: one project per activity, and a record of the subjects each holds.
//
// The hub publishes a volume; this draws it. A project is an activity the corpus holds records for, and a unit is one
// subject inside it, so the room states what the volume says and nothing of its own. Where the center published footage
// or a still for a subject, that is the unit's own window, so the room shows the web version rather than a record alone.
// Nothing here decides what a subject is: it writes what the index and the documents say.
//
// `--check` answers whether the committed projects and the board spec are what those say, the way the board is checked
// against its folders.

import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const WWW = join(ROOT, '..');
// The list and the documents travel in `corpus/`, which this tool writes; the export and the site documents are read
// from the site's committed snapshot and content.
const INDEX = join(ROOT, 'corpus', 'index.json');
const EXPORT_FILE = join(WWW, 'hub', 'src', 'data', 'corpus.json');
const DOC_DIRS = [join(WWW, 'hub', 'src', 'posts'), join(WWW, 'hub', 'src', 'further')];

/**
 * The numbers the measurements wrote, by subject.
 *
 * A bench run's payload is its own statement: an array per store, one row per size, and a field for each thing it
 * measured. The rows the center draws come from here rather than from a page, because a page chooses what to compare and
 * the room does not.
 */
/** Every bench run with its own payload, newest first, from the one export document. */
const EXPORTED = existsSync(EXPORT_FILE) ? JSON.parse(readFileSync(EXPORT_FILE, 'utf8')) : null;
const RUNS = EXPORTED ? { runs: EXPORTED.runs ?? [] } : null;

/** The unit a field is measured in, read from the name the run gave it. */
function unitOf(field) {
  if (field.endsWith('_us')) return 'µs';
  if (field.endsWith('_bytes') || field === 'page_size') return 'bytes';
  if (field.endsWith('_answers')) return 'answers';
  if (field.endsWith('_accesses')) return 'accesses';
  return '';
}

/**
 * The name a run is read by: the platform it ran on, and the day and revision it was made from.
 *
 * A record's key is `activity/revision/platform/subject/created`, so the key already states all three. `261022:9630d41`
 * is the form a reader scans: the day first, because that is how runs are found, and the revision after it, because that
 * is what a result is comparable across.
 */
function leafOf(key) {
  const [, revision, platform, , created] = key.split('/');
  const day = (created ?? '').slice(2, 10).replace(/-/g, '');
  return `${platform} ${day}:${revision}`;
}

/**
 * What a subject holds: its records, one leaf each.
 *
 * The tree is the corpus's own answer rather than a host's directory, which is what lets a shipped board read it. Two
 * runs of one revision on one day are two runs, and the second says so rather than hiding behind the first.
 */
function treeOf(subject) {
  const seen = new Map();
  return subject.records.map((key) => {
    const name = leafOf(key);
    const at = (seen.get(name) ?? 0) + 1;
    seen.set(name, at);
    return { name: at === 1 ? name : `${name} #${at}` };
  });
}

/**
 * The token one run's numbers are filed under.
 *
 * The token is the platform, the created stamp and the revision, joined by a character the scenario language does not
 * read as the start of a comment. The run's origin in the room is `subject/store/token`, because an entry's writer is
 * the first segment: the subject wrote the number, and the run is which observation of it this is.
 */
function tokenOf(run) {
  const compact = (run.created ?? '').replace(/[-:]/g, '').slice(0, 15);
  return `${run.platform}@${compact}@${run.revision}`;
}

/**
 * A measurement's numbers as the lines a room reads them from.
 *
 * Every run the corpus holds writes its own lines, and the origin is the run and the store together, so the same store
 * measured twice is two series rather than one overwritten. Nothing is summed or picked here.
 */
function measuredLines(subject) {
  const runs = RUNS?.runs?.filter((run) => run.subject === subject.id) ?? [];
  const lines = [];
  for (const run of runs) {
    const token = tokenOf(run);
    for (const [store, rows] of Object.entries(run.payload ?? {})) {
      if (!Array.isArray(rows)) continue;
      for (const row of rows) {
        const size = row.records ?? null;
        for (const [field, value] of Object.entries(row)) {
          if (field === 'records' || typeof value !== 'number') continue;
          const name = size === null ? field : `${field}@${size}`;
          // The line is four arguments wide, so a field whose name states no unit carries one that says so.
          lines.push(`measured ${name} ${value} ${unitOf(field) || '-'} ${subject.id}/${store}/${token}`);
        }
      }
    }
  }
  return lines;
}

/** What this mode is called, and the corpus it draws. */
const BRAND = 'Space';
const NOTE =
  'Ktema Systems Corpus: one cockpit over three blackboards, the demonstrations, the measurements, and the verification ' +
  'records, each a space of its own. Space is the cockpit in this mode.';

/** The blackboard a plan is declared on, because a plan is what a demonstration will prove. */
const PLANS_ON = 'demo';

/**
 * The blackboards the center holds.
 *
 * A corpus is one envelope and not one place. The demonstrations, the measurements, and the verification records are
 * three record spaces, and a space is what a project is here: each gets its own run, its own readings and its own ground
 * on the shell. What FIH keeps single is the envelope, so a later reader can join them when a measurement, a
 * demonstration, and a verification record are about the same thing, and that join is a fact on the parent board rather
 * than a room they share today.
 */
const BLACKBOARDS = {
  demo: {
    id: 'corpus-demo',
    title: 'Demonstrations',
    /** Where this blackboard stands on the shell, in degrees. Adjacent boards are a quarter apart, so a reader on one board
     *  does not read another's place beside it: a board is one space, and an adjacent one is furniture from a board this
     *  is not. */
    sector: [0, 8],
    readings: { on: ['shell', 'graph', 'records', 'intents', 'act', 'docs'], main: 'shell' },
  },
  bench: {
    id: 'corpus-bench',
    title: 'Measurements',
    sector: [90, -8],
    // A measurement is a table of numbers, and its own reading draws it: the board opens on the figures, so a reader who
    // comes for volume-sweep is shown its chart rather than a point on a shell they then have to leave. The shell stays
    // in the bar, and it is where the subjects stand beside each other.
    readings: { on: ['shell', 'figures', 'graph', 'records', 'docs'], main: 'figures' },
  },
  verify: {
    id: 'corpus-verify',
    title: 'Verification',
    sector: [180, 8],
    // A verification record states what the tree publishes rather than what a run did, so it opens on the record and
    // carries no figures and no plans.
    readings: { on: ['shell', 'graph', 'records', 'docs'], main: 'shell' },
  },
};

/**
 * The place's own box, which is the coordinate system a unit's position is written in.
 *
 * The frame reads a place's own x as `x / vh`, and the window a unit opens is a patch of the shell, so the box is sized
 * for the grid a corpus needs: the step below is a window's own width, and the box holds the square grid it makes.
 */
const VIEW = [0, 0, 760, 560];

/**
 * The window a take or a still opens in, in cells of the graticule.
 *
 * A unit stands at a point and its window is a patch around that point, so the cell count is a size in the same angles
 * the shell is divided into. It is named once here because the grid below has to be at least this wide: two windows a
 * cell apart and the same size overlap, which is what a board of sixteen takes read as before this number decided the
 * spacing.
 */
const WINDOW_CELLS = [1.2, 0.75];

/** The cell of the graticule a window is measured in, which is the board package's own division. */
const CELL_DEGREES = 10;

/** The radius the shell's angles are read from, which is the board package's own seat. */
const SHELL = 1.25;

/** How much wider than its picture a unit's stand is, which is the room the board's own tilt takes back. */
const GAP = 1.15;

/**
 * How far apart two stands are, in the place's own coordinates: the room one unit's picture takes.
 *
 * The box is a width in place coordinates that the shell reads as an angle, so a window's width in degrees converts to a
 * distance here by the box's own aspect and the radius it is read from. A step smaller than a window is two windows drawn
 * over each other. The unit's stand is its picture's box, so the height is the height a picture is drawn at rather than
 * the width the grid advances by: a window is 1.2 cells across and 0.75 down, and a step that made both equal would leave
 * the rows three times further apart than the pictures in them need.
 *
 * The step is more than the window, because a board is read from an angle: a unit nearer the camera draws its window
 * larger than one further away, so two windows that only touch on the shell overlap in the picture. The margin is what
 * the tilt takes back.
 */
function stepOf() {
  const [, , , vh] = VIEW;
  const perPlace = 1 / vh;
  const across = Math.ceil(((WINDOW_CELLS[0] * CELL_DEGREES * Math.PI) / 180) * SHELL * GAP / perPlace);
  const down = Math.ceil(((WINDOW_CELLS[1] * CELL_DEGREES * Math.PI) / 180) * SHELL * GAP / perPlace);
  return { across, down };
}

/**
 * Where one of `count` subjects stands, in the place's own coordinates.
 *
 * The grid is laid out against the box rather than against a fixed step, because a fixed step is a layout that leaves its
 * own ground as soon as the corpus holds more than it was written for. The spacing is a window's own width, so a unit
 * never stands under its neighbour's picture.
 *
 * A place is a patch of a sphere, and a sphere read from the front is wide at its middle and narrow at its poles. A board
 * that fills a row edge to edge and then starts the next one at the same width paints the same picture twice as wide at
 * the equator as at the top, which is the smear this grid exists to avoid. So the members are split into two halves and
 * each half is laid on its own hemisphere's cap: the rows above the middle and the rows below it, which is what reads as a
 * theatre rather than as a banner of takes.
 *
 * Each half is split once more, again above and below its own middle. Half a shell has the same shape as the whole of one,
 * and a half laid as a single band of rows reads as a stripe in the lower half of the picture, on the ground the pilot is
 * standing on. A quarter's rows sit above and below the quarter's middle, so the pictures cover the shell evenly.
 */
function placeOf(index, count) {
  const [vx, vy, vw, vh] = VIEW;
  const step = stepOf();
  const fit = Math.max(1, Math.floor(vw / step.across));
  const half = Math.ceil(count / 2);
  const top = index < half;
  const inHalf = top ? index : index - half;
  const inThisHalf = top ? half : count - half;
  // A square grid is what puts members above and below the middle of their own half: the columns are the root of the
  // count, held inside what the box can hold, and the rows follow from the columns.
  const columns = Math.max(1, Math.min(fit, Math.ceil(Math.sqrt(inThisHalf))));
  const rows = Math.max(1, Math.ceil(inThisHalf / columns));
  const column = inHalf % columns;
  const row = Math.floor(inHalf / columns);
  // The half's own middle stands on the middle of its own band, so the rows above the middle are its upper quarter and the
  // rows below it the lower one, whichever half the unit is in.
  const spreadX = (columns - 1) * step.across;
  const spreadY = (rows - 1) * step.down;
  const left = (vx + vw) / 2 - spreadX / 2;
  const band = (vh / 2 - spreadY) / 2;
  const middle = top ? vy + band : vy + vh - band;
  return [Math.round(left + column * step.across), Math.round(middle - spreadY / 2 + row * step.down)];
}

/**
 * Where the takes are served.
 *
 * A take is published by the site and read from there: the export names it as the path the site serves, and the site
 * ships the file, so the picture and the take are one origin. That is what a texture upload needs, because a medium is
 * read into a canvas and a canvas will not take pixels from an origin that does not allow it. A bucket was the earlier
 * answer and it is not one: a second origin has to be told which hosts may read it, and a request that host did not
 * expect is a take that does not play.
 */
const SITE = 'https://hub.ktema.systems';

/**
 * The deployment this board is published as.
 *
 * A deployment is a board's, so the center is not the demonstration's address with a different board on it: its own
 * project, its own address, and the lines its card opens with rather than a demonstration's.
 *
 * The corpus's words live with the surface that draws them while that surface is being built: a family Delta takes is a
 * change to Delta, and a declaration kept in another tree drifts from the family it was written for.
 */
const DEPLOY = {
  project: 'ktema-corpus-viewer',
  url: 'https://space.ktema.systems/',
  title: 'Space',
  about: [
    'Delta is a viewer project, and this board is Space: the records Ktema Systems published, drawn by Delta. Each entry is a record with the revision it was made on and an address it is read by.',
    'The corpus board is where those records are published. This viewer reads that board and makes nothing up: every entry is a record somebody deposited.',
    'The demonstrations, the measurements, and the verification records are three spaces here, because a demonstration shows what a product does, a measurement states what a run cost, and a verification record states what the tree publishes. They are separate blackboards in one envelope, so a later reader can join them.',
    'Each demonstration opens the page that states its procedure and its footage at the corpus hub. A measurement opens its figures here, drawn from the records of its runs. A verification record opens the page that states the tree it was read from.',
    'Every figure is the run\'s own. Nothing on this board is a demonstration of Delta itself: that is delta.demo.ktema.systems.',
  ],
};

const index = JSON.parse(readFileSync(INDEX, 'utf8'));
const subjects = index.subjects ?? [];
// The subjects the export states a plan for. A plan is content and never a record, so this is empty for a normal export.
const PLANNED = new Set((index.plans ?? []).map((plan) => plan.id));
if (subjects.length === 0) throw new Error('corpus/index.json names no subject');

const activities = [];
for (const subject of subjects) {
  if (!activities.includes(subject.activity)) activities.push(subject.activity);
}

/**
 * A document's `ktma:` fields, which is where a page names the video it plays. The frontmatter is simple enough to read
 * here: a key at two spaces, a quoted value, or a folded block whose lines are indented four.
 */
function frontmatter(text) {
  const lines = text.split('\n');
  if (lines[0] !== '---') return {};
  let end = 1;
  while (end < lines.length && lines[end] !== '---') end += 1;
  const body = lines.slice(1, end);
  const fields = {};
  for (let at = 0; at < body.length; at += 1) {
    // A key at no indent is the page's own, and a key at two is one of `ktma`'s: both are read, because a plan states its
    // title at the top and its claim under `ktma`, and a parser that read only one indent saw a page with neither.
    const match = /^(?:\s{2})?([A-Za-z_]+):\s*(.*)$/.exec(body[at]);
    if (!match) continue;
    const [, key, rest] = match;
    const value = rest.trim();
    if (value.startsWith('>') || value.startsWith('|')) {
      const parts = [];
      while (at + 1 < body.length && /^\s{4,}\S/.test(body[at + 1])) parts.push(body[(at += 1)].trim());
      fields[key] = parts.join(' ');
    } else {
      fields[key] = value.replace(/^"|"$/g, '');
    }
  }
  return fields;
}

/** Every page the site publishes, by the name its file is, read from the site's documents. */
const pages = new Map();
for (const docs of DOC_DIRS) {
  if (!existsSync(docs)) continue;
  const walk = (directory) => {
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      const path = join(directory, entry.name);
      if (entry.isDirectory()) {
        walk(path);
        continue;
      }
      if (!entry.isFile() || !entry.name.endsWith('.md')) continue;
      pages.set(entry.name.replace(/\.md$/, ''), frontmatter(readFileSync(path, 'utf8')));
    }
  };
  walk(docs);
}

/**
 * The page a subject's own statement is.
 *
 * A subject and a page are both named by the corpus, and the names do not always agree: a take is filed under the name of
 * what it shows, and a measurement's page states the claim the measurement rests on. The joins are the corpus's own, so
 * nothing here decides that two names mean the same thing.
 */
function pageOf(subject) {
  const own = pages.get(subject.id);
  if (own) return own;
  // A page names what it shows by address, and the address is the join: a take filed under the subject's own name sits at
  // a path that carries it, so the path and not the whole address is what is compared.
  for (const fields of pages.values()) {
    const named = `${fields.source ?? ''} ${fields.video ?? ''} ${fields.poster ?? ''}`;
    if (named.includes(subject.id)) return fields;
    // A take renamed to a shorter path still states the page's own name in its `ktma:id`, and that is the last join
    // between a subject and the page that plays it.
    if (fields.id && fields.id === subject.id) return fields;
  }
  // A page names the line it is about, and a line rests on subjects: a page whose line names this subject and no other is
  // its page.
  for (const fields of pages.values()) {
    const rests = fields.line ? (index.claims?.[fields.line] ?? []) : [];
    if (rests.length === 1 && rests[0] === subject.id) return fields;
  }
  return undefined;
}

/** The address the site serves a path at, which is where a take and a still are both read from. */
function addressOf(path) {
  if (!path) return undefined;
  if (/\w+:\/\//.test(path)) return path;
  // A page names its take as the path the site serves it from, so the site is where the address is.
  if (path.startsWith('/')) return `${SITE}${path}`;
  return undefined;
}

/** An address as the window it opens in: the extension says whether it is footage or a picture. */
function publishedOf(path) {
  const at = addressOf(path);
  if (!at) return undefined;
  if (/\.(?:png|jpe?g|webp|avif|gif)(?:[?#]|$)/i.test(at)) return { src: at, medium: 'image' };
  if (/\.(?:mp4|webm|mov|m4v)(?:[?#]|$)/i.test(at)) return { src: at, medium: 'video' };
  return undefined;
}

/**
 * The footage a page plays, when what it names is footage rather than the page's own subject.
 *
 * A page may name footage by address or by a path the hub already serves, so both are read the same way: what decides
 * is the file the address ends in, not whether it carries a scheme.
 */
function videoOf(page) {
  const named = publishedOf(page?.video);
  if (named) return named;
  const source = publishedOf(page?.source);
  if (source?.medium === 'video') return source;
  // A page whose kind is footage and whose address states no extension plays its own source as a take.
  const at = addressOf(page?.source);
  return page?.kind === 'video' && at ? { src: at, medium: 'video' } : undefined;
}

/**
 * What a subject published, as the pictures its own stand holds.
 *
 * A page states where its take is published, which is where a reader is sent to watch it; the record states the artifact
 * as produced, which can be a path this site does not serve. The page is read first for that reason: a run's record
 * names the video the corpus kept, and the page is the statement that moves when the video is published elsewhere. A
 * stand is the box of one picture, so it holds one window and no more: a take and the still beside it are two windows
 * in one box, drawn over each other and over their neighbour. The still is what a take shows before its own first
 * frame, so it is handed over as the take's poster rather than stood up beside it, which is one entry reading as one
 * picture.
 */
function mediaOf(subject) {
  const page = pageOf(subject);
  const video = videoOf(page) ?? publishedOf(subject.object?.path);
  // A still stands only where there is no take: a measurement has a picture and no footage, and a run has both.
  const still = publishedOf(page?.poster);
  const picture = video ?? still;
  return picture ? [{ ...picture, poster: video ? still?.src : undefined }] : [];
}

/**
 * The pages the corpus states and has not recorded.
 *
 * A plan is a page the export states as one: nothing in the volume answers for it yet. It is declared as an intent
 * rather than drawn as a unit, because a unit says a run exists. A page with a record behind it is a document to fix.
 */
function plansOf(subjects, planned) {
  const delivered = new Set(subjects.filter((subject) => !planned.has(subject.id)).map((subject) => subject.id));
  const plans = [];
  for (const [id, fields] of pages) {
    // A page states the subject it becomes by `ktma.id` where its file name is not the subject, so both are asked.
    const subject = fields.id ?? id;
    if (delivered.has(subject)) continue;
    if (fields.demonstration) continue;
    if (fields.kind !== 'planned' && fields.kind !== undefined && !planned.has(subject)) continue;
    if (!fields.claim) continue;
    plans.push({ id, subject, title: fields.title ?? id, claim: fields.claim });
  }
  return plans;
}

const files = new Map();

// Validate every activity before writing anything: a new activity must reach BLACKBOARDS, and a
// failure halfway through would leave some boards regenerated and others stale.
const missingBoards = activities.filter((activity) => !BLACKBOARDS[activity]);
if (missingBoards.length) {
  throw new Error(
    `corpus/index.json names ${missingBoards.length === 1 ? 'an activity' : 'activities'} the board has no place ` +
      `for: ${missingBoards.join(', ')}. Add a blackboard to BLACKBOARDS in tools/corpus-board.mjs.`,
  );
}

for (const activity of activities) {
  const board = BLACKBOARDS[activity];
  const held = subjects.filter((subject) => subject.activity === activity);

  const units = {};
  held.forEach((subject, at) => {
    const unit = { icon: 'workspace', at: { record: placeOf(at, held.length) } };
    const media = mediaOf(subject);
    if (media.length) {
      unit.views = media.map(({ src, medium, poster }) => ({
        id: `${subject.id}-${medium === 'image' ? 'still' : 'take'}`,
        kind: 'media',
        src,
        medium,
        cells: WINDOW_CELLS,
        // The frame the take shows until it has decoded its own first: the still the same page publishes, so a take a
        // reader has not started reads as the photograph rather than as a black rectangle.
        ...(poster ? { poster } : {}),
      }));
    }
    // A measurement's unit stands as its records rather than as a window: the runs it holds are its children, named by the
    // day and revision each was made from, and opening one is the reading. A window over the whole subject would draw
    // every run's numbers inside the place they were measured, which is furniture around the one thing a reader asked for.
    if (activity === 'bench') {
      delete unit.views;
    }
    // A demonstration with no footage carries no window. It is a page that states the work before a run exists, and a
    // window frame over nothing would ask a reader to open what is not there: the entry stands as a subject among the
    // others, and its page is what the row opens.
    units[subject.id] = unit;
  });

  const project = {
    format: 'project/1',
    id: board.id,
    resources: [
      // A subject is a name the place stands with a record behind it, and nothing is asked of it: the atoms the exhibition
      // board assembles for its machines would make every subject an agent the console offers to address. The
      // demonstration's subjects hold their runs; a measurement's runs are listed in its own window, so its subject holds
      // no tree and a reader is not offered a row that opens nothing.
      { kind: 'kinds', at: { workspace: ['holds'] } },
      // Each subject's elements are declared here rather than asked of a room: a shipped corpus has no room, and the records
      // a subject holds are the corpus's own answer, not a host's directory. A measurement holds its runs the same way a
      // demonstration does, so a run is a row under its subject rather than a window over all of them.
      {
        kind: 'sources',
        at: held.map((subject) => ({ member: subject.id, kind: 'mock', tree: treeOf(subject) })),
      },
      { kind: 'record', at: `projects/${board.id}/${board.id}.txt` },
      { kind: 'channel', at: 'sim' },
      { kind: 'status', at: 'running' },
      // The readings this blackboard stands. The hex floor is left out, because a subject is a record with a page and a
      // picture rather than a thing standing at a cell.
      { kind: 'views', at: board.readings },
      {
        kind: 'place',
        at: {
          view: VIEW,
          sector: board.sector,
          // No boundary. A cell says where a cockpit's place ends, and a board of records ends where its pictures do: a
          // ring around the pictures is furniture around nothing, and two of them read as two spaces to cross between.
          ground: false,
          mark: activity,
          // What one record means here: an observation a run made, read by the panel this build installs under `corpus`.
          // A board that names a panel it does not hold is drawn by the frame's envelope, so the name is the only part
          // a project states.
          recordPanel: 'corpus',
          // What one subject is, opened: an information table rather than the frame's form, because a corpus has no
          // cockpit to fly and nothing here is placed by a pilot.
          memberPanel: 'corpus',
          store: { label: board.title },
          units,
        },
      },
    ],
  };

  const lines = [
    `# ${board.title}`,
    '#',
    '# Generated by tools/corpus-board.mjs from corpus/index.json. A subject is a unit, and the volume holds one record',
    '# for it. Do not edit: change the export and run the tool.',
    '',
    'seed 1',
    '',
  ];
  held.forEach((subject) => {
    // The record a subject is established by is the one its own store holds: a room names the subject, and a store a reader
    // opens on a unit is that unit's. The activity the record was filed under is the blackboard, not a writer in it.
    lines.push(`fact ${subject.id} 1 ${subject.id}`);
    for (const line of measuredLines(subject)) lines.push(line);
  });

  // A plan is work declared and not delivered, and Kletos delivers an intent rather than a note. So the board states a
  // plan where the frame reads work, which is the intents: the agent that picks it up is the one that runs the
  // demonstration and writes the record that replaces it with a unit.
  //
  // One blackboard carries them, because a plan is one piece of work and two boards are two spaces: the same intent on
  // both would be the same work declared twice, and a reader closing it on one would leave it open on the other. The
  // demonstrations hold it, because a plan is what a demonstration will prove.
  if (activity === PLANS_ON) {
    for (const plan of plansOf(subjects, PLANNED)) {
      lines.push(`intent ${plan.id} ${plan.id} ${plan.id}`);
    }
  }

  files.set(join('projects', board.id, 'project.json'), `${JSON.stringify(project, null, 2)}\n`);
  files.set(join('projects', board.id, `${board.id}.txt`), `${lines.join('\n').replace(/\n+$/, '')}\n`);
}

const spec = {
  note: NOTE,
  // The name the cockpit goes by in this mode, so a run of it says what it is drawing rather than the platform's own
  // name. `--brand` still overrides it.
  brand: BRAND,
  // What this board calls the rows it lists. The center holds subjects, so a reader is told that rather than a cockpit's
  // word for a machine it can ask.
  vocabulary: { member: { one: 'subject', many: 'subjects' } },
  // The deployment this board is published as, which is the center's own and not the demonstration's.
  deploy: DEPLOY,
  opens: BLACKBOARDS.demo.id,
  order: activities.map((activity) => BLACKBOARDS[activity].id),
};
files.set('projects/corpus.board.json', `${JSON.stringify(spec, null, 2)}\n`);

let drift = 0;
for (const [path, text] of files) {
  const full = join(ROOT, path);
  const now = existsSync(full) ? readFileSync(full, 'utf8') : '';
  if (process.argv.includes('--check')) {
    if (now !== text) {
      console.error(`${path} is not what the index and the documents say: run \`node tools/corpus-board.mjs\``);
      drift += 1;
    }
    continue;
  }
  mkdirSync(join(ROOT, path, '..'), { recursive: true });
  writeFileSync(full, text);
}

if (process.argv.includes('--check')) {
  if (drift > 0) process.exit(1);
  console.log(`projects/corpus-* and corpus.board.json match the index: ${activities.length} blackboard(s), ${subjects.length} subject(s)`);
} else {
  console.log(
    `wrote ${activities.length} blackboard(s) over ${subjects.length} subject(s): ${activities.join(', ')}`,
  );
}
