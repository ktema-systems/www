// Assemble the board from the project folders.
//
// A project is one folder: `projects/<id>/project.json` is its entry, and `projects/board.json` names the order. The board
// the frame reads is generated from the two, so adding or removing a project is one folder and one line.
//
// `--set <name>` assembles `projects/<name>.board.json` into `projects/<name>.json` instead. A set is a selection of the
// same folders, which is how one application serves an exhibition and a customer: the projects are shared, the board that
// names them is not.
//
// `--check` answers whether the committed board is what the folders say, which is what `tests/board.test.ts` asks: a
// board edited by hand instead of regenerated is the drift this exists to catch.

import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));

const argv = process.argv.slice(2);
const at = argv.indexOf('--set');
const set = at >= 0 ? argv[at + 1] : undefined;
if (at >= 0 && (!set || set.startsWith('-'))) {
  console.error('--set wants the name of a set: --set highlight reads projects/highlight.board.json');
  process.exit(1);
}

const NAME = set ? join('projects', `${set}.json`) : 'projects.json';
const SPEC = set ? join(ROOT, 'projects', `${set}.board.json`) : join(ROOT, 'projects', 'board.json');
const BOARD = join(ROOT, NAME);

/** The board the folders declare, or the name that made it impossible. */
function assemble() {
  const spec = JSON.parse(readFileSync(SPEC, 'utf8'));

  const projects = new Map();
  for (const entry of readdirSync(join(ROOT, 'projects'), { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const path = join(ROOT, 'projects', entry.name, 'project.json');
    if (!existsSync(path)) continue;
    const project = JSON.parse(readFileSync(path, 'utf8'));
    if (projects.has(project.id)) {
      throw new Error(`two folders declare ${project.id}: ${entry.name} and the one before it`);
    }
    projects.set(project.id, project);
  }

  for (const id of spec.order) {
    if (!projects.has(id)) throw new Error(`the board names ${id}, and no project.json declares it`);
  }
  // The complete board names every packaged project. A set is a selection of them, so only the complete one is held to
  // that, and a project a set carries instead of the exhibition board is still named somewhere: a room of its own is a
  // reason for a folder, not an orphan.
  if (!set) {
    const named = new Set(spec.order);
    for (const file of readdirSync(join(ROOT, 'projects')).filter((name) => name.endsWith('.board.json') && name !== 'board.json')) {
      const other = JSON.parse(readFileSync(join(ROOT, 'projects', file), 'utf8'));
      for (const id of other.order ?? []) named.add(id);
    }
    for (const id of projects.keys()) {
      if (!named.has(id)) throw new Error(`${id} is packaged, and no board names it`);
    }
  }
  // The project the bare demonstration address opens on. It lives here rather than in an entry so that no entry names
  // a project, and a board exported without that project fails here instead of opening on nothing.
  if (spec.opens !== undefined && !projects.has(spec.opens)) {
    throw new Error(`the board opens on ${spec.opens}, and no project.json declares it`);
  }

  return { note: spec.note, opens: spec.opens, projects: spec.order.map((id) => projects.get(id)) };
}

const text = `${JSON.stringify(assemble(), null, 2)}\n`;

if (process.argv.includes('--check')) {
  const committed = existsSync(BOARD) ? readFileSync(BOARD, 'utf8') : '';
  if (committed !== text) {
    console.error(`${NAME} is not what the folders say: run \`npm run board\`${set ? ` -- --set ${set}` : ''}`);
    process.exit(1);
  }
  console.log(`${NAME} matches the folders`);
} else {
  writeFileSync(BOARD, text);
  console.log(`wrote ${NAME}: ${JSON.parse(text).projects.length} projects`);
}
