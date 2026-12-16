// The entity surface as a resource, held without a transport and without a project baked in.
//
// The MCP server, a future HTTP server, and the cockpit all read one entity. The mapping is project-parameterized and
// plain data, so a second transport can serve the same resources without a copy of it.

import { expect, test } from 'vitest';
import {
  memberOf,
  resourceContents,
  resourceList,
  resourceOf,
  type EntitySnapshot,
} from '../tools/entity-resource';

const ENTITY: EntitySnapshot = {
  id: 'usv-1',
  kind: 'boat',
  role: null,
  status: 'ready',
  abilities: ['sail', 'evacuate'],
  commands: [{ name: 'sail', does: 'sail where it was sent' }],
  position: [455, 162],
  heading: 0,
  views: [],
  holdsAt: 'usv-1',
};

test('a resource name carries the project it belongs to, and comes back as the entity', () => {
  const uri = resourceOf('drone', 'usv-1');
  expect(uri).toBe('kletos://drone/entity/usv-1');
  expect(memberOf('drone', uri)).toBe('usv-1');
  expect(memberOf('game', uri), 'another project does not answer for it').toBeNull();
  expect(memberOf('drone', 'kletos://drone/entity/')).toBeNull();
});

test('the listing says what each resource is, and the read returns the snapshot unchanged', () => {
  expect(resourceList('drone', [ENTITY])).toEqual([
    {
      uri: 'kletos://drone/entity/usv-1',
      name: 'usv-1',
      description: 'boat, ready',
      mimeType: 'application/json',
    },
  ]);
  expect(resourceContents('kletos://drone/entity/usv-1', ENTITY)).toEqual([
    {
      uri: 'kletos://drone/entity/usv-1',
      mimeType: 'application/json',
      text: JSON.stringify(ENTITY),
    },
  ]);
});
