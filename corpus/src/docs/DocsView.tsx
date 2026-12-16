// The pages the corpus is shown by, listed here and opened on the site.
//
// The corpus is rendered once, by the site. This reading states what that site published and opens a page where it
// lives, so there is one rendering of a document and this is an index of it. The list arrives from the site's own
// `pages.json`, which the site generates from the same data its pages are built from, so a document added to the corpus
// is a page, a sitemap entry, and a row here after one build.

import { useEffect, useMemo, useState } from 'react';
import { ExternalLink, FileText } from 'lucide-react';
import { cn } from '@ssccsorg/skene-ui';
import { registerReading } from '@ssccsorg/skene-frame/lib/readings';
import DOCS_INDEX from '../corpus/docs.json';

/** One page the site published, as its manifest states it. */
interface Published {
  id: string;
  title: string;
  url: string;
  kind?: string;
  /** What the page is: a demonstration, a measurement, or a plan. The site states it and this reads it. */
  category?: 'demonstration' | 'bench' | 'planned';
}

/** Where the site is served when this build names none. */
const DEFAULT_SITE = 'https://hub.ktema.systems';

/** The export this board was taken from, which the site states its own against. */
const LOCAL_DIGEST = (DOCS_INDEX as { digest?: string }).digest ?? '';

/**
 * The site this board points at.
 *
 * `site` on the address is the local case: the site served on this host. A build that names `VITE_SITE_URL` states its
 * own, and the published center points at the site it was made for.
 */
function siteOf(): string {
  const asked = new URLSearchParams(window.location.search).get('site');
  if (asked) return asked.replace(/\/$/, '');
  const built = import.meta.env.VITE_SITE_URL as string | undefined;
  return (built || DEFAULT_SITE).replace(/\/$/, '');
}

/** The documents the corpus holds, as the list a site that did not answer is shown by. */
const FALLBACK: Published[] = (
  DOCS_INDEX as { documents: { id: string; title: string }[] }
).documents.map((doc) => ({
  id: doc.id,
  title: doc.title,
  url: `/${doc.id}`,
}));

export function DocsView() {
  const site = useMemo(siteOf, []);
  const [pages, setPages] = useState<Published[]>(FALLBACK);
  const [error, setError] = useState<string | null>(null);
  const [siteDigest, setSiteDigest] = useState<string>('');

  useEffect(() => {
    let live = true;
    fetch(`${site}/pages.json`, { cache: 'no-cache' })
      .then((answer) => {
        if (!answer.ok) throw new Error(`the site answered ${answer.status}`);
        return answer.json() as Promise<{ digest?: string; pages?: Published[] }>;
      })
      .then((held) => {
        if (!live) return;
        if (held.digest) setSiteDigest(held.digest);
        if (held.pages?.length) setPages(held.pages);
      })
      .catch((reason: Error) => {
        if (live) setError(reason.message);
      });
    return () => {
      live = false;
    };
  }, [site]);

  const stale = Boolean(siteDigest && LOCAL_DIGEST && siteDigest !== LOCAL_DIGEST);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-center gap-2 border-b border-border/60 px-3 py-1 text-[10.5px] text-muted-foreground">
        <span className="truncate" title={site}>
          {site.replace(/^https?:\/\//, '')}
        </span>
        <a
          href={`${site}/`}
          target="_blank"
          rel="noreferrer"
          className="ml-auto flex shrink-0 items-center gap-1 hover:text-foreground"
        >
          open the site <ExternalLink className="size-3" />
        </a>
      </div>

      {error ? (
        <p data-region="pages-note" className="border-b border-border/60 px-3 py-1 text-[10.5px] text-muted-foreground">
          The page list did not load ({error}); the corpus documents are listed instead.
        </p>
      ) : null}
      {stale ? (
        <p data-region="pages-stale" className="border-b border-border/60 px-3 py-1 text-[10.5px] text-muted-foreground">
          The site was built from another corpus ({siteDigest.slice(0, 12)}); this board is {LOCAL_DIGEST.slice(0, 12)}.
        </p>
      ) : null}

      <ul data-region="pages-list" className="min-h-0 flex-1 overflow-auto py-1">
        {pages.map((each) => (
          <li key={each.url}>
            <a
              data-page={each.url}
              href={`${site}${each.url}`}
              target="_blank"
              rel="noreferrer"
              title={`${each.url} on ${site.replace(/^https?:\/\//, '')}`}
              className={cn(
                'group flex items-baseline gap-2 px-3 py-1 text-[11.5px] transition-colors',
                'text-muted-foreground hover:bg-accent/40 hover:text-foreground',
              )}
            >
              <span className="min-w-0 flex-1 truncate">{each.title}</span>
                {each.category ? (
                  <span
                    data-category={each.category}
                    title={each.category}
                    className={cn(
                      'shrink-0 rounded-sm border px-1 font-mono text-[9.5px] uppercase tracking-wide',
                      each.category === 'bench'
                        ? 'border-border/70 text-muted-foreground'
                        : each.category === 'planned'
                          ? 'border-dashed border-border/70 text-muted-foreground/80'
                          : 'border-foreground/30 text-foreground/80',
                    )}
                  >
                    {each.category === 'bench' ? 'bench' : each.category === 'planned' ? 'planned' : 'demo'}
                  </span>
                ) : null}
              <span className="shrink-0 font-mono text-[10px] text-muted-foreground/70">{each.url}</span>
              <ExternalLink className="size-3 shrink-0 opacity-0 transition-opacity group-hover:opacity-100" />
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * The site's pages, as a reading a project asks for.
 *
 * The corpus is rendered once, so a board that means to be the center points at that rendering rather than making a
 * second one: the list states what the site published, and a page opens where it is.
 */
export const DOCS = registerReading({
  key: 'docs',
  path: '/docs',
  View: DocsView,
  asked: true,
  button: { order: 12, title: 'pages', Icon: FileText },
});
