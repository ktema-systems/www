// The board this build carries, named for the host that reads it.
//
// A deployment ships one board and the runs it names, and the frame reads both from the same place once it knows the
// file. Empty is the frame's own name, which is every build made before a set existed.

import type { Host } from '@ssccsorg/skene-frame';

const board = import.meta.env.VITE_BOARD as string | undefined;

export const onBoard = (host: Host): Host =>
  board ? { ...host, endpoints: { ...host.endpoints, board } } : host;
