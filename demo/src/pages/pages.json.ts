import type { APIRoute } from 'astro';
import { getItems, getSurfaces } from '../data/source';
import { collectionsOf } from '../data/collections';
import corpus from '../data/corpus.json';

/**
 * The pages this site published, as the list another surface navigates by.
 *
 * A center that frames the site needs the site's own index rather than a second copy of it, so the index is generated
 * from the same data the pages are. A page added to the corpus is in this list and in the sitemap on the next build.
 */
export const GET: APIRoute = async () => {
  const [items, surfaces] = await Promise.all([getItems(), getSurfaces()]);
  const collections = collectionsOf(items);
  const pages = [
    ...items.map((artifact) => ({
      id: artifact.id,
      title: artifact.title,
      url: artifact.page,
      kind: artifact.kind,
      category: artifact.category,
    })),
    ...collections.map((collection) => ({
      id: collection.id,
      title: collection.title,
      url: collection.page,
      kind: 'listing',
      category: 'demonstration' as const,
    })),
    ...surfaces.map((surface) => ({
      id: surface.id,
      title: surface.title,
      url: `/${surface.id}`,
      kind: 'planned',
      category: surface.category,
    })),
  ];

  return new Response(JSON.stringify({ digest: corpus.digest, pages }), {
    headers: {
      'content-type': 'application/json; charset=utf-8',
      // A public index, read by the center on another origin.
      'access-control-allow-origin': '*',
      'cache-control': 'public, max-age=60',
    },
  });
};
