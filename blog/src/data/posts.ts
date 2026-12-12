// The posts, as this site reads them.
//
// A post is a Markdown document under `blog/src/posts`. It is read through the same document reader the corpus hub uses,
// so a missing title, a missing description and an unreadable date are repaired or reported by one piece of code. A post
// is dated, so a missing date is printed where the document was read and the post is ordered after the dated ones.
import { isText, readDocuments, type SourceEntry } from '../../../lib/site/documents';

export interface BlogPost {
  /** The address: `/<id>`, taken from the file name. */
  id: string;
  title: string;
  /** What a reader learns before opening it, in one or two sentences. */
  description: string;
  /** The day the post is dated, where it states one. */
  date?: string;
  /** A still the board draws instead of the mark, where the post has one of its own. */
  poster?: string;
  /** What the still shows, for a reader who cannot see it. */
  posterAlt?: string;
  /** The post, as Markdown, with the header removed. */
  body: string;
}

/** The posts, newest first. Two posts on one day are ordered by their address, so the list is stable. */
export function buildPosts(entries: SourceEntry[]): BlogPost[] {
  return readDocuments(entries, { base: 'blog/src/posts', dated: true })
    .map((document) => ({
      id: document.id,
      title: document.title,
      description: document.description,
      date: document.date,
      poster: isText(document.data.poster) ? document.data.poster : undefined,
      posterAlt: isText(document.data.posterAlt) ? document.data.posterAlt : undefined,
      body: document.body,
    }))
    .sort((a, b) => {
      if ((a.date ?? '') !== (b.date ?? '')) return (a.date ?? '') < (b.date ?? '') ? 1 : -1;
      return a.id.localeCompare(b.id);
    });
}
