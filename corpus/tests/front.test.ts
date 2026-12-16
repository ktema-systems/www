// The address a window opens is the launcher's when there is one.
//
// A window the launcher starts is a client of the stack that launcher serves, and that stack answers on
// loopback. The public name is what a phone reaches, so opening it from this host would put the tunnel between
// the window and the stack, and a Cloudflare 502 or a dropped connector would read as a stack that is down while
// it is answering.

import { expect, test } from 'vitest';
import { DEFAULT_URL, frontFor } from '../src/kletos/works';

test('the launcher front wins over the saved address', () => {
  expect(frontFor('http://127.0.0.1:9191', 'https://klet.ktema.systems')).toBe('http://127.0.0.1:9191');
});

test('a window with no launcher opens what a previous connect proved', () => {
  expect(frontFor(null, 'https://example.test')).toBe('https://example.test');
});

test('and a first launch opens the default', () => {
  expect(frontFor(null, '')).toBe(DEFAULT_URL);
});
