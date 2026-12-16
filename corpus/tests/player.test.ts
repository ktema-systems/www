// The player's two derivations: the key a record is known by, and the two directions it runs in.
//
// A record is rebuilt from the wire and from the file both, so a pick has to be nameable without the
// object, and the chain has to be walkable from either end. These are the functions that make a
// transport possible; without them the views can only follow the feed.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';

import { keyOf } from '@ssccsorg/skene-kernel';
import { causesOf, effectsOf } from '@ssccsorg/skene-kernel';
import { linkRecord, links, type WireRecord } from '@ssccsorg/skene-frame/lib/record-client';
import { bundleOf, type ProjectDocument } from '@ssccsorg/skene-frame/lib/project';
import { buildModel } from '@ssccsorg/skene-frame/lib/world';
import type { Entry } from '@ssccsorg/skene-kernel';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const board = JSON.parse(readFileSync(`${ROOT}projects.json`, 'utf8')) as {
  projects: ProjectDocument[];
};

function drive() {
  const project = board.projects.find((entry) => entry.id === 'drive');
  const bundle = bundleOf(project as ProjectDocument, board.projects);
  bundle.text = readFileSync(`${ROOT}${bundle.record}`, 'utf8');
  return buildModel(bundle.text ?? '', bundle);
}

const model = drive();
const by = (label: string) => model.records.find((record) => record.label === label) as Entry;

test('a record is known by its name, or by where its reading stands', () => {
  expect(keyOf(by('replace-bearing'))).toBe('intent:replace-bearing');
  expect(keyOf(by('bearing-replaced'))).toBe('fact:bearing-replaced');
  const reading = model.records.find((record) => !record.label && record.cycle === 23) as Entry;
  expect(keyOf(reading)).toBe('fact:servo-drive-1/cycle#23');
});

test('the key is the same on the wire as in the file, which is what lets a pick survive a frame', () => {
  // The whole point of the key: a record that arrived over a socket and one read out of the file have
  // to be the same record, because a view holds one and the run holds the other.
  const file = by('replace-bearing');
  const wire: WireRecord = {
    seq: 3,
    kind: 'intent',
    at: file.at,
    label: 'replace-bearing',
    fromLabel: 'window-now',
    description: file.description,
  };
  const reading = links();
  reading.named.set('window-now', by('window-now'));
  const streamed = linkRecord(reading, wire);
  expect(streamed).not.toBeNull();
  expect(keyOf(streamed as Entry)).toBe(keyOf(file));
});

test('a declaration came from the fact it started at, and a fact came from its declaration', () => {
  const intent = by('replace-bearing');
  expect(causesOf(intent).map((link) => link.role)).toEqual(['from_facts']);
  expect(causesOf(intent)[0].record.label).toBe('window-now');

  const produced = by('bearing-replaced');
  const from = causesOf(produced);
  expect(from.map((link) => link.role)).toEqual(['produced_by']);
  expect(from[0].record.label).toBe('replace-bearing');

  expect(causesOf(by('resumed')), 'a plain reading has no links of its own').toEqual([]);
});

test('a declaration led to the taker and to the fact it produced', () => {
  const roles = effectsOf(by('replace-bearing'), model.records).map((link) => link.role);
  expect(roles).toEqual(['claimed_by', 'to_fact']);
});

test('a fact led to the declaration that started from it', () => {
  const links = effectsOf(by('window-now'), model.records);
  expect(links.map((link) => link.role)).toEqual(['declared']);
  expect(links[0].record.label).toBe('replace-bearing');
  // The end of the run is an end: nothing follows the reading that closed it.
  expect(effectsOf(by('resumed'), model.records)).toEqual([]);
  expect(effectsOf(by('bearing-bounds'), model.records), 'a hint declares nothing').toEqual([]);
});

test('the chain is walkable from either end and it meets', () => {
  const start = by('window-now');
  const intent = effectsOf(start, model.records)[0].record;
  expect(causesOf(intent)[0].record.label).toBe('window-now');
  const produced = effectsOf(intent, model.records)[1].record;
  expect(causesOf(produced)[0].record.label).toBe('replace-bearing');
});
