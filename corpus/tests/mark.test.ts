// The storage's mark is the project's own favicon, and this is the pin: the path the board draws is
// rebuilt from `public/ktema.svg` and held equal to it, coordinate for coordinate, so the drawing cannot
// drift from the file the tab carries.
//
// `src/brand.tsx` transcribes the favicon once because the frame draws the mark at three sizes in two
// coordinate systems, and a request per place would be a request per frame. A transcription is a second
// copy, and a second copy is the thing that goes stale; this test is what makes it not.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';
import { MARK as KTEMA_MARK, MARK_VIEWBOX as KTEMA_VIEWBOX } from '../src/brand';

const ROOT = fileURLToPath(new URL('../', import.meta.url));

test('the mark the board draws is the favicon’s own drawing', () => {
  const svg = readFileSync(`${ROOT}public/ktema.svg`, 'utf8');
  expect(svg.match(/viewBox="([^"]+)"/)?.[1], 'the box is the box the component sizes against').toBe(
    `0 0 ${KTEMA_VIEWBOX} ${KTEMA_VIEWBOX}`,
  );

  const parts: string[] = [];
  for (const polygon of svg.matchAll(/<polygon points="([^"]+)"/g)) {
    const points = polygon[1]
      .trim()
      .split(/\s+/)
      .map((pair) => pair.split(',').join(' '));
    parts.push(`M${points[0]}${points.slice(1).map((point) => `L${point}`).join('')}Z`);
  }
  for (const line of svg.matchAll(/<line x1="([^"]+)" y1="([^"]+)" x2="([^"]+)" y2="([^"]+)"/g)) {
    parts.push(`M${line[1]} ${line[2]}L${line[3]} ${line[4]}`);
  }

  expect(KTEMA_MARK, 'the two shapes and the six spokes, rebuilt from the file').toBe(parts.join(''));
});
