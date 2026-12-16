// The entity as a resource, kept apart from the transport that carries it.
//
// MCP, HTTP, and the cockpit all read the same entity: the place's declaration, the machine's commands, and where it
// stands. The URI scheme, the listing, and the contents are here as plain functions over a snapshot, so a server can be
// packaged or moved out of this process without a copy of the mapping, and a second transport serves the same resources
// by calling the same three functions.

/** What an entity resource serves, which is the reading `/v1/entities` gives. */
export interface EntitySnapshot {
  id: string;
  kind: string;
  role: string | null;
  status: string;
  abilities: string[];
  commands: { name: string; does: string }[];
  position: [number, number] | null;
  heading: number | null;
  views: unknown[];
  holdsAt: string;
}

/** One resource a client may read, in the shape MCP's `resources/list` returns. */
export interface EntityResource {
  uri: string;
  name: string;
  description: string;
  mimeType: string;
}

/** The resource name one entity is read at under a project. */
export function resourceOf(project: string, id: string): string {
  return `kletos://${project}/entity/${encodeURIComponent(id)}`;
}

/** The entity a resource name points at under a project, or null for a name that project does not serve. */
export function memberOf(project: string, uri: string): string | null {
  const prefix = `kletos://${project}/entity/`;
  if (!uri.startsWith(prefix)) return null;
  const id = decodeURIComponent(uri.slice(prefix.length));
  return id || null;
}

/** Every entity the space stands, as resources. */
export function resourceList(project: string, entities: EntitySnapshot[]): EntityResource[] {
  return entities.map((entity) => ({
    uri: resourceOf(project, entity.id),
    name: entity.id,
    description: `${entity.kind}${entity.role ? `, ${entity.role}` : ''}, ${entity.status}`,
    mimeType: 'application/json',
  }));
}

/** One entity's contents, as the resource read returns them. */
export function resourceContents(uri: string, entity: EntitySnapshot) {
  return [{ uri, mimeType: 'application/json', text: JSON.stringify(entity) }];
}
