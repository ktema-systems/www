// The version beside the name is the build, not a number kept by hand.
//
// The frame calls a version it only knows as a constant a placeholder, because a cockpit is asked which build it is and a
// placeholder answers with the same string for every build. So the build stamps the date of the commit it was made from,
// and this holds the stamp to that commit rather than to a shape that a hand-written number could also match.

import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';

import { brand } from '../src/brand';

const ROOT = fileURLToPath(new URL('../', import.meta.url));

test('the version is a date and a commit, so a reader can place the build', () => {
  expect(brand.version).toMatch(/^v\d{6}\+[0-9a-f]{4,}$/);
});

test('the version is the commit this build was made from', () => {
  // A build with no commit behind it, which is one made from a tarball, names its own version instead.
  if (process.env.DELTA_VERSION) return;
  const stamped = execFileSync('git', ['log', '-1', '--format=%cd %h', '--date=format:%y%m%d'], {
    cwd: ROOT,
    encoding: 'utf8',
  }).trim();
  const [date, hash] = stamped.split(' ');
  expect(brand.version).toBe(`v${date}+${hash}`);
});
