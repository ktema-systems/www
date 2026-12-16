import { createRoot } from 'react-dom/client';
// The same four surfaces the product installs, because a demonstration of the product is the product. What is not
// imported is the cockpit's own layer: no connect form, no credential proof, no shell subscription, and no room
// registration, so a demonstration cannot be asked for a stack it does not have.
import '@ssccsorg/skene-view-media';
import '@ssccsorg/skene-view-map';
import '@ssccsorg/skene-view-shell';
import '@ssccsorg/skene-view-graph';
import { Frame, NarrowNotice, offTheShelf } from '@ssccsorg/skene-frame';
import { demoBrand } from './brand';
import { onBoard } from '../board';
// The readings the corpus rooms ask for: a reading is drawn where a project names it, so a board that names none of them
// is the demonstration it already was.
import '../figures/FiguresView';
import '../figures/kind';
import '../figures/held';
import '../docs/DocsView';
import '../pagekind/PageView';
import '../record/CorpusRecord';
import '../record/CorpusMember';
import '../styles.css';

const root = document.getElementById('root');
if (!root) throw new Error('the page has no root to render into');

// The demonstration opens on the project the board names. The frame already routes the project an address names, so the
// bare address is the one thing this entry says: without it the board opens on its first project, which is the
// product's. Which project that is stays in `projects/board.json`, so this entry names none of them.
const opening = import.meta.env.VITE_OPENS as string | undefined;
const search = new URLSearchParams(window.location.search);
if (opening && !search.has('project')) {
  search.set('project', opening);
  window.history.replaceState(
    null,
    '',
    `${window.location.pathname}?${search.toString()}${window.location.hash}`,
  );
}

createRoot(root).render(
  <>
    <Frame brand={demoBrand} host={onBoard(offTheShelf)} />
    <NarrowNotice title="This cockpit is drawn for a wide screen." below="lg" dismissible>
      On a phone the rails and the panels overlap, so open this on a display at least 1024 pixels wide.
    </NarrowNotice>
  </>,
);
