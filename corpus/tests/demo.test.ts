// Corpus Space is the corpus over a read-only shelf rather than a shell.
//
// What keeps that true is the pair of entries, not a promise. The viewer mounts the frame over a host that reports no
// shell, so the board and the runs it draws are the files the build shipped. A connect form or a launcher subscription
// reaching this entry would ask a reader for a credential a static build cannot use, which is the one regression this
// suite is here to catch.

import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';

import { NO_SHELL, offTheShelf } from '@ssccsorg/skene-frame';
import { setHost } from '@ssccsorg/skene-frame/lib/host';
import { bundleOf, type ProjectDocument } from '@ssccsorg/skene-frame/lib/project';
import { demoBrand } from '../src/demo/brand';

const entry = readFileSync(new URL('../src/demo/main.tsx', import.meta.url), 'utf8');

test('the viewer host has no shell and says its files are the board', () => {
  expect(offTheShelf.reachable).toBe(false);
  expect(offTheShelf.static).toBe(true);
  expect(offTheShelf.roomByDefault).toBeUndefined();
  expect(offTheShelf.connect).toBeUndefined();
  expect(offTheShelf.start).toBeUndefined();
});

test('the viewer host refuses a command rather than reaching for one', async () => {
  await expect(offTheShelf.ask('health')).rejects.toThrow(NO_SHELL);
});

test('the viewer entry imports nothing of a cockpit host', () => {
  expect(entry).not.toMatch(/from\s+'(?:\.\.\/)+kletos\//);
  expect(entry).not.toMatch(/from\s+'(?:\.\.\/)+main/);
  expect(entry).toContain('offTheShelf');
  expect(entry).toContain('NarrowNotice');
});

test('the viewer opens on the project the board names, and its entry names none', () => {
  const board = JSON.parse(readFileSync(new URL('../projects/corpus.json', import.meta.url), 'utf8')) as {
    opens?: string;
    projects: ProjectDocument[];
  };
  expect(board.opens, 'the viewer has a project to open on').toBeTruthy();
  expect(board.projects.map((project) => project.id), 'and it is one the board lists').toContain(board.opens);
  expect(entry).toContain('import.meta.env.VITE_OPENS');
  expect(entry, 'the entry names no project').not.toContain(board.opens!);
});

test('the viewer declares itself read-only', () => {
  expect(demoBrand.status).toBe('read-only');
});

test('the viewer reads the board it ships', () => {
  const board = JSON.parse(readFileSync(new URL('../projects/corpus.json', import.meta.url), 'utf8')) as {
    projects: ProjectDocument[];
  };
  setHost(offTheShelf);
  try {
    for (const project of board.projects) expect(() => bundleOf(project, board.projects)).not.toThrow();
  } finally {
    setHost(undefined);
  }
});
