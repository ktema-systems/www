// A page on the site, as a window kind: the entry's way to the rendering that states it.
//
// A corpus is rendered once, by the site. A board that listed the pages and drew none of them would be a table of
// addresses, so this kind makes the entry itself the way there: its row states the page, and its pin opens that page
// where it lives. Nothing is painted on the shell, because a page is not a picture of the space.

import { useMemo } from 'react';
import { AppWindow, ExternalLink } from 'lucide-react';
import { Button, CONTROL, cn } from '@ssccsorg/skene-ui';
import { registerViewKind, type WindowPage, type WindowRow } from '@ssccsorg/skene-frame/lib/view-kinds';
import { statusOf } from '@ssccsorg/skene-frame/lib/windows';
import { useWorld } from '@ssccsorg/skene-frame/hooks/useWorld';
import type { DeclaredView, UnitView, World } from '@ssccsorg/skene-kernel';

/** A declared page view as this build holds it: an address, and the name it is read by. */
function readPage(declared: DeclaredView): UnitView | null {
  if (!declared.src) return null;
  return {
    id: declared.id,
    kind: 'page',
    src: declared.src,
    cells: declared.cells,
    status: statusOf(declared),
    from: declared.from,
    to: declared.to,
  };
}

/** The address a window names, read from the space's own declarations. */
function addressOf(world: World, id: string): string | undefined {
  const view = world.views.find((each) => each.id === id);
  return view && 'src' in view ? view.src : undefined;
}

/** The path a page is known by, which is what the site calls it. */
function labelOf(address: string): string {
  try {
    return new URL(address).pathname;
  } catch {
    return address;
  }
}

/**
 * The window's own box, which carries the press.
 *
 * A page has no picture, so the frame draws this and nothing else: the pin sits at the window's handle, and the box is
 * where the address is read. The frame's pick takes the press, so the box is a target and the opening is its handle.
 */
function PagePage({ id, at, world }: WindowPage) {
  const address = addressOf(world, id);
  if (!address) return null;
  return (
    <div
      data-region="page-window"
      data-window={id}
      title={address}
      className="pointer-events-none absolute flex items-end justify-end rounded-[2px] border border-dashed border-border/60 p-1.5 text-muted-foreground"
      style={{ left: at.left, top: at.top, width: at.width, height: at.height }}
    >
      <ExternalLink className="size-3 opacity-60" />
    </div>
  );
}

/** The body under a member's row: the page's address, and the control that opens it. */
function PageBody({ view }: WindowRow) {
  const address = view.kind === 'page' && 'src' in view ? view.src : undefined;
  if (!address) return null;
  return (
    <p data-region="shows-page" className="flex items-center gap-2 text-[11.5px] text-muted-foreground">
      <span className="min-w-0 flex-1 truncate font-mono">{labelOf(address)}</span>
      <a href={address} target="_blank" rel="noreferrer" className="shrink-0 hover:text-foreground">
        open
      </a>
    </p>
  );
}

/**
 * The control that opens the page, which is the window's own action.
 *
 * The frame gives a kind one control on a window's pin and on a member's row, and this kind has no surface to send a
 * picture to: the one thing a page window does is open its page. So the control is the open.
 */
function OpenPage({ origin, where }: { origin: string; where: 'row' | 'handle' }) {
  const { world } = useWorld();
  const address = useMemo(() => {
    const view = world?.views.find((each) => each.origin === origin && each.kind === 'page');
    return view && 'src' in view ? view.src : undefined;
  }, [world, origin]);
  if (!address) return null;
  const open = () => window.open(address, '_blank', 'noopener');
  if (where === 'row') {
    return (
      <button
        type="button"
        data-region="page-open"
        title={`open ${labelOf(address)}`}
        onClick={() => open()}
        className="flex size-4 shrink-0 items-center justify-center rounded-sm text-muted-foreground hover:text-foreground"
      >
        <ExternalLink className="size-3" />
      </button>
    );
  }
  return (
    <Button
      size="icon-xs"
      variant="ghost"
      className={cn(CONTROL)}
      data-region="page-open"
      title={`open ${labelOf(address)}`}
      onPointerDown={(event) => event.stopPropagation()}
      onClick={(event) => {
        event.stopPropagation();
        open();
      }}
    >
      <ExternalLink />
    </Button>
  );
}



export const PAGE = registerViewKind({
  kind: 'page',
  label: 'page',
  Icon: AppWindow,
  read: readPage,
  Page: PagePage,
  Row: PageBody,
  Forward: OpenPage,
});
