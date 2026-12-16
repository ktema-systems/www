// The demonstration is the product over a shelf rather than a shell.
//
// What keeps that true is the pair of entries, not a promise. The demonstration mounts the same frame and the same brand
// over a host that reports no shell, so the board and the runs it draws are the files the build copied beside them. A
// connect form or a launcher subscription reaching this entry would ask a reader for a credential a static build cannot
// use, which is the one regression this suite is here to catch.

import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';

import { NO_SHELL, offTheShelf } from '@ssccsorg/skene-frame';
import { setHost } from '@ssccsorg/skene-frame/lib/host';
import { bundleOf, type ProjectDocument } from '@ssccsorg/skene-frame/lib/project';
import { demoBrand } from '../src/demo/brand';
import { kletosHost } from '../src/kletos/host';

const entry = readFileSync(new URL('../src/demo/main.tsx', import.meta.url), 'utf8');

test('the demonstration host has no shell and says its files are the board', () => {
  expect(offTheShelf.reachable).toBe(false);
  expect(offTheShelf.static).toBe(true);
  expect(offTheShelf.roomByDefault).toBeUndefined();
  expect(offTheShelf.connect).toBeUndefined();
  expect(offTheShelf.start).toBeUndefined();
});

test('the demonstration host refuses a command rather than reaching for one', async () => {
  await expect(offTheShelf.ask('health')).rejects.toThrow(NO_SHELL);
});

test('the demonstration entry imports nothing of the cockpit', () => {
  expect(entry).not.toMatch(/from\s+'(?:\.\.\/)+kletos\//);
  // The shelf host and the narrow notice are the frame's, so the entry names the package rather than a local copy.
  expect(entry).toContain('offTheShelf');
  expect(entry).toContain('NarrowNotice');
});

test('the demonstration opens on the project the board names, and its entry names none', () => {
  // The frame routes the project an address names, so the demo names it once rather than reordering the board: a bare
  // address lands on the board's opening project and every other project stays in the rail. The name is the board's
  // rather than this file's, so a project folder that leaves takes its name with it.
  const board = JSON.parse(readFileSync(new URL('../projects/board.json', import.meta.url), 'utf8')) as {
    opens?: string;
    order: string[];
  };
  expect(board.opens, 'the demonstration has a project to open on').toBeTruthy();
  expect(board.order, 'and it is one the board lists').toContain(board.opens);
  expect(entry).toContain('import.meta.env.VITE_OPENS');
  expect(entry, 'the entry names no project').not.toContain(board.opens);
});

// What the screen says about itself is copy and moves with the author's hand, so it is not asserted. What the screen
// declares is what a reader is given to rely on.
test('the demonstration declares itself read-only', () => {
  expect(demoBrand.status).toBe('read-only');
});

// A build made outside the development launcher has no room to ask, so it must not reach the loopback address the sim
// answers on: that request is what a browser reports as permission to reach the reader's own machine.
test('the product build asks nothing of the reader machine without the launcher', () => {
  expect(kletosHost.reachable).toBe(false);
  expect(kletosHost.static).toBe(true);
});

// The board is one file and the demonstration is not the build that registers the cockpit's room: a project that names
// `stack` would otherwise make the demonstration refuse to read the board it ships.
test('the demonstration reads the board it ships', () => {
  const board = JSON.parse(readFileSync(new URL('../projects.json', import.meta.url), 'utf8')) as {
    projects: ProjectDocument[];
  };
  setHost(offTheShelf);
  try {
    for (const project of board.projects) expect(() => bundleOf(project, board.projects)).not.toThrow();
  } finally {
    setHost(undefined);
  }
});
