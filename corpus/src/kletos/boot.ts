// What Delta does when a window opens: one subscription, then one proof.
//
// The frame calls this once, from the host it was drawn over. It is a plain function rather than a hook because the
// frame is not a component here: what it returns is how to stop.

import { everConnected, useConnect } from './connect';
import { feed, frontFor, frontUrl, type StackState } from './works';

/**
 * The stack's own report, as the shell emits it, and the credential a previous run proved.
 *
 * Delta does not probe. The shell that holds this window already asks every two seconds and emits the answer on each
 * change, and a second probe here would be a second opinion about one stack: the two would disagree for as long as it
 * takes one of them to catch up, and the badge would blink for no reason.
 *
 * A window launched with a credential from a previous run comes up connected without anybody pressing anything. A
 * first launch has nothing to prove, so it asks the stack nothing and stays on the form it was going to show anyway.
 *
 * The launcher's front comes first when there is one. This window was started over that stack, and it answers on
 * loopback: the public name is what a phone reaches, and asking it from here would make the tunnel's own failures
 * read as a stack that is down while it is answering.
 */
export function boot(): () => void {
  let stop: (() => void) | null = null;
  let gone = false;

  void feed<StackState>('stack-state', (state) => useConnect.getState().applyStack(state)).then((off) => {
    // A subscription that arrives after the frame is gone would keep a listener on a window nobody reads.
    if (gone) off();
    else stop = off;
  });

  void (async () => {
    const front = await frontUrl();
    const state = useConnect.getState();
    if (front) {
      const fields = { ...state.fields, baseUrl: frontFor(front, state.fields.baseUrl) };
      useConnect.setState({ fields });
      await state.connect(fields, false);
      return;
    }
    if (everConnected()) void state.connect(state.fields);
    else void state.refresh();
  })();

  return () => {
    gone = true;
    stop?.();
  };
}
