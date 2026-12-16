import { createRoot } from 'react-dom/client';
// The kinds this deployment draws. Footage is a package of its own, so importing it is what installs it.
import '@ssccsorg/skene-view-media';
import '@ssccsorg/skene-view-map';
import '@ssccsorg/skene-view-shell';
import '@ssccsorg/skene-view-graph';
import { Frame } from '@ssccsorg/skene-frame';
import { brand } from './brand';
import { onBoard } from './board';
import { kletosHost } from './kletos/host';
// The readings this deployment adds. A reading is carried where a project names it, so importing it is what makes it
// available to the rooms that ask, and what keeps every other board as it was.
import './figures/FiguresView';
import './figures/kind';
import './figures/held';
import './docs/DocsView';
import './pagekind/PageView';
import './record/CorpusRecord';
import './record/CorpusMember';
import './styles.css';

// No StrictMode: its double mount opens the record stream twice, and the first socket has already delivered records by
// the time it is closed, which the second one's arrival list has no way to subtract. One connection per project is the
// invariant this dashboard rests on.
const root = document.getElementById('root');
if (!root) throw new Error('the page has no root to render into');

createRoot(root).render(<Frame brand={brand} host={onBoard(kletosHost)} />);
