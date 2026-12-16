// Every record a run writes is written through a member the place declares.
//
// A record's origin names the entity that wrote it. A name the place does not stand is a record about nothing: the board
// would draw it nowhere, and a pick on it would open a member that does not exist. The store is the exception the place
// makes for itself: it is the composition the record is read from rather than a member standing in the space.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';
import { entityOf, parseScenario } from '@ssccsorg/skene-kernel';
import { bundleOf, type ProjectDocument } from '@ssccsorg/skene-frame/lib/project';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const board = JSON.parse(readFileSync(`${ROOT}projects.json`, 'utf8')) as { projects: ProjectDocument[] };

for (const document of board.projects) {
  test(`${document.id} writes only through members its place declares`, () => {
    const bundle = bundleOf(document, board.projects);
    const { records } = parseScenario(readFileSync(`${ROOT}${bundle.record}`, 'utf8'));
    const place = bundle.place;
    const declared = new Set(Object.keys(place.units ?? {}));
    if (place.store?.label) declared.add(place.store.label);
    const stray = records
      .map((record) => entityOf(record.origin ?? ''))
      .filter((entity, index, all) => entity && !declared.has(entity) && all.indexOf(entity) === index);
    expect(stray, `${document.id} names a writer its place does not stand`).toEqual([]);
  });
}
