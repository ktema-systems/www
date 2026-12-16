// Delta's host: the shell it runs in, and the room and the form that go with it.
//
// The frame reaches a deployment through one object and no more: whether a shell exists, one command, one event, the
// room a project that names none is answered by, the proof that room asks for, and the form that connects it. What the
// commands mean stays here, where the deployment is, and the frame learns none of them.

import { NO_SHELL, type Host, type Screen } from '@ssccsorg/skene-frame';
import { ConnectCard } from './ConnectCard';
import { boot } from './boot';
import { everConnected, useConnect } from './connect';
import './register';

interface Shell {
  invoke: (command: string, args?: Record<string, unknown>) => Promise<unknown>;
  listen: ((event: string, handler: (message: { payload: unknown }) => void) => Promise<() => void>) | null;
}

/**
 * The shell this window was started in, when it was started in one.
 *
 * Tauri injects `__TAURI__` when the global is on and `__TAURI_INTERNALS__` either way, so both are checked. A browser,
 * which is how this view is developed, has neither.
 */
function shell(): Shell | null {
  const global = globalThis as unknown as {
    __TAURI__?: { core?: { invoke?: Shell['invoke'] }; event?: { listen?: Shell['listen'] } };
    __TAURI_INTERNALS__?: { invoke?: Shell['invoke'] };
  };
  const invoke = global.__TAURI__?.core?.invoke ?? global.__TAURI_INTERNALS__?.invoke;
  if (!invoke) return null;
  return { invoke, listen: global.__TAURI__?.event?.listen ?? null };
}

/**
 * The window's own screen, when this view is a desktop window.
 *
 * A webview owns the screen, so its switch is the one that matters; a tab has none and the frame's browser path
 * answers instead. The window library is imported when it is asked for, so a browser build never loads it.
 */
const frame = async () => {
  const { getCurrentWindow } = await import('@tauri-apps/api/window');
  return getCurrentWindow();
};

const screen: Screen = {
  whole: async () => {
    if (!shell()) throw new Error(NO_SHELL);
    return (await frame()).isFullscreen();
  },
  set: async (whole) => {
    if (!shell()) throw new Error(NO_SHELL);
    await (await frame()).setFullscreen(whole);
  },
};

/**
 * Delta's host.
 *
 * `reachable` is read at the call rather than captured, because the bridge is a global that a test stands up after
 * this module is loaded. The default room follows the same rule the frame used to hold for itself: a window with a
 * shell is a stack, and a window without one is the demonstration's sim.
 */
export const kletosHost: Host = {
  get reachable() {
    return shell() !== null;
  },
  /**
   * Whether the board and the runs are the files this window shipped with.
   *
   * A window with a shell is over a stack, and a window the development launcher started is over the sim it started
   * beside it. A browser started any other way has neither: the record beside the page is the whole of what it draws,
   * and the sim's loopback address belongs to the launcher. Saying so is what keeps a page from reaching for a port on
   * the reader's own machine, which is the request a browser reports as a permission.
   */
  get static() {
    return shell() === null && import.meta.env.VITE_SIM !== '1';
  },
  ask: async <T,>(command: string, args?: Record<string, unknown>): Promise<T> => {
    const found = shell();
    if (!found) throw new Error(NO_SHELL);
    return (await found.invoke(command, args)) as T;
  },
  listen: async <T,>(event: string, handler: (payload: T) => void): Promise<() => void> => {
    const found = shell();
    if (!found?.listen) return () => {};
    const stop = await found.listen(event, (message) => handler(message.payload as T));
    return () => void stop();
  },
  roomByDefault: () => (shell() ? 'stack' : 'sim'),
  prove: () => useConnect.getState().prove(),
  everConnected,
  connect: ConnectCard,
  screen,
  start: boot,
};
