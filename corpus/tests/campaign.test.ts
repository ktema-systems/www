// A campaign read from a run: the conditions the villa mission declares, and the proof that refuses a declaration the
// evaluator would read as less than it says.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';

import { campaignAt, runsOf } from '@ssccsorg/skene-kernel';
import { validateProject } from '@ssccsorg/skene-frame/lib/contract';
import { parseScenario } from '@ssccsorg/skene-kernel';
import type { Campaign, Condition, Entry } from '@ssccsorg/skene-kernel';

const here = (path: string) => fileURLToPath(new URL(path, import.meta.url));
const BOARD = JSON.parse(readFileSync(here('../projects.json'), 'utf8')) as {
  projects: { id: string; resources: { kind: string; at: unknown }[] }[];
};
const VILLA = BOARD.projects.find((project) => project.id === 'villa') as {
  id: string;
  resources: { kind: string; at: unknown }[];
};
const CAMPAIGN = (VILLA.resources.find((resource) => resource.kind === 'campaigns')?.at as Campaign[])[0];
const RUN = parseScenario(readFileSync(here('../projects/villa/villa-vigie.txt'), 'utf8')).records;

const stateOf = (now: number) => campaignAt(CAMPAIGN, RUN, now);

test('the villa campaign begins at the emergency, ends at treatment, and reads the record for each objective', () => {
  const waiting = stateOf(0);
  expect(waiting.state).toBe('pending');
  expect(waiting.objectives.every((objective) => objective.state === 'waiting')).toBe(true);

  expect(stateOf(7).state).toBe('pending');

  const declared = stateOf(8);
  expect(declared.state).toBe('running');
  expect(declared.startedAt).toBe(8);
  expect(declared.objectives.find((each) => each.objective.id === 'lift-called')?.state).toBe('open');

  expect(stateOf(28).objectives.find((each) => each.objective.id === 'lift-called')?.state).toBe('met');
  expect(stateOf(74).objectives.find((each) => each.objective.id === 'robot-down')?.state).toBe('met');

  const scan = stateOf(80);
  expect(scan.objectives.find((each) => each.objective.id === 'scan-reported')?.state).toBe('met');
  expect(scan.objectives.find((each) => each.objective.id === 'patient-arrived')?.state).toBe('open');

  const arrived = stateOf(170);
  expect(arrived.objectives.find((each) => each.objective.id === 'patient-arrived')?.state).toBe('met');
  expect(arrived.state).toBe('running');

  const complete = stateOf(176);
  expect(complete.state).toBe('ended');
  expect(complete.endedAt).toBe(176);
  expect(complete.met).toBe(5);
  expect(complete.failed).toBe(false);
});

test('an objective whose window closes is missed even when the record writes it later', () => {
  const run: Entry[] = [
    { kind: 'fact', at: 0, label: 'go' },
    { kind: 'fact', at: 20, label: 'late' },
  ];
  const campaign: Campaign = {
    id: 'trial',
    title: 'trial',
    start: { fact: 'go' },
    end: { time: 100 },
    objectives: [{ id: 'late', title: 'late', when: { fact: 'late' }, within: 10 }],
  };
  expect(campaignAt(campaign, run, 5).objectives[0].state).toBe('open');
  const closed = campaignAt(campaign, run, 30);
  expect(closed.objectives[0].state).toBe('missed');
  expect(closed.failed).toBe(true);
});

test('an optional miss does not fail the campaign', () => {
  const run: Entry[] = [{ kind: 'fact', at: 0, label: 'go' }];
  const campaign: Campaign = {
    id: 'trial',
    title: 'trial',
    start: { fact: 'go' },
    end: { time: 100 },
    objectives: [{ id: 'later', title: 'later', when: { fact: 'later' }, within: 5, optional: true }],
  };
  const closed = campaignAt(campaign, run, 10);
  expect(closed.objectives[0].state).toBe('missed');
  expect(closed.failed).toBe(false);
});

test('a condition can be the run its own clock, even where no record stands', () => {
  const campaign: Campaign = {
    id: 'trial',
    title: 'trial',
    start: { time: 5 },
    end: { time: 10 },
    objectives: [{ id: 'seven', title: 'seven', when: { time: 7 } }],
  };
  const empty: Entry[] = [];
  expect(campaignAt(campaign, empty, 4).state).toBe('pending');
  expect(campaignAt(campaign, empty, 5).startedAt).toBe(5);
  expect(campaignAt(campaign, empty, 8).startedAt).toBe(5);
  expect(campaignAt(campaign, empty, 8).objectives[0].state).toBe('met');
  expect(campaignAt(campaign, empty, 10).state).toBe('ended');
});

test('all, any, not, count and time are one vocabulary over the records', () => {
  const run: Entry[] = [
    { kind: 'fact', at: 1, label: 'a' },
    { kind: 'hint', at: 2, label: 'b' },
    { kind: 'intent', at: 3, label: 'c' },
    { kind: 'fact', at: 4, label: 'd' },
  ];
  const met = (condition: Condition, now: number) => {
    const campaign: Campaign = {
      id: 'trial',
      title: 'trial',
      start: { time: 0 },
      end: { time: 1000 },
      objectives: [{ id: 'one', title: 'one', when: condition }],
    };
    return campaignAt(campaign, run, now).objectives[0].state === 'met';
  };

  expect(met({ all: [{ fact: 'a' }, { hint: 'b' }] }, 2)).toBe(true);
  expect(met({ all: [{ fact: 'a' }, { hint: 'b' }] }, 1)).toBe(false);
  expect(met({ any: [{ fact: 'missing' }, { intent: 'c' }] }, 3)).toBe(true);
  expect(met({ any: [{ fact: 'missing' }, { intent: 'c' }] }, 2)).toBe(false);
  expect(met({ not: { fact: 'a' } }, 0)).toBe(true);
  expect(met({ not: { fact: 'a' } }, 1)).toBe(false);
  expect(met({ count: { kind: 'fact', atLeast: 2 } }, 3)).toBe(false);
  expect(met({ count: { kind: 'fact', atLeast: 2 } }, 4)).toBe(true);
  expect(met({ count: { kind: 'intent', atLeast: 1 } }, 2)).toBe(false);
  expect(met({ time: 5 }, 4)).toBe(false);
  expect(met({ time: 5 }, 5)).toBe(true);
});

const proof = (campaigns: unknown) =>
  validateProject({
    format: 'project/1',
    id: 'trial',
    resources: [
      { kind: 'record', at: 'projects/drive/drive.txt' },
      { kind: 'campaigns', at: campaigns },
    ],
  });

test('a campaign declaration is proved before the evaluator reads it', () => {
  expect(
    proof([
      {
        id: 'one',
        title: 'one',
        start: { fact: 'a' },
        end: { all: [{ fact: 'b' }, { time: 10 }] },
        objectives: [{ id: 'first', title: 'first', when: { any: [{ hint: 'c' }, { count: { kind: 'fact', atLeast: 2 } }] } }],
      },
    ]).ok,
  ).toBe(true);
});

test('a condition with two keys, an unknown field and a repeated name are refused with their places', () => {
  const twoKeys = proof([{ id: 'one', title: 'one', start: { fact: 'a', time: 0 }, end: { fact: 'b' } }]);
  expect(twoKeys.ok).toBe(false);
  if (!twoKeys.ok) expect(twoKeys.issues.map((issue) => issue.path)).toContain('campaigns[0].start');

  const unknown = proof([{ id: 'one', title: 'one', start: { fact: 'a' }, end: { fact: 'b' }, objective: [] }]);
  expect(unknown.ok).toBe(false);
  if (!unknown.ok) expect(unknown.issues.map((issue) => issue.path)).toContain('campaigns[0].objective');

  const repeated = proof([
    { id: 'one', title: 'one', start: { fact: 'a' }, end: { fact: 'b' } },
    { id: 'one', title: 'two', start: { fact: 'a' }, end: { fact: 'b' } },
  ]);
  expect(repeated.ok).toBe(false);

  const empty = proof([]);
  expect(empty.ok).toBe(false);
  if (!empty.ok) expect(empty.issues.map((issue) => issue.path)).toContain('campaigns');
});

const spider = BOARD.projects.find((project) => project.id === 'spiderwing') as {
  id: string;
  resources: { kind: string; at: unknown }[];
};
const spiderRecord = spider.resources.find((resource) => resource.kind === 'record')?.at as string;
const spiderCampaigns = spider.resources.find((resource) => resource.kind === 'campaigns')?.at as Campaign[];

test('a project holds the run it opens and every run its campaigns name, once each', () => {
  expect(runsOf(spiderRecord, spiderCampaigns)).toEqual([
    'projects/spiderwing/spiderwing.txt',
    'projects/spiderwing/spiderwing-patrol.txt',
  ]);
  // Two campaigns and the project's own run are two runs: the campaign that names no run is read over the project's.
  expect(spiderCampaigns).toHaveLength(2);
  expect(spiderCampaigns.find((campaign) => campaign.record)?.id).toBe('night-patrol');
});

test('the incident run is the project record, and its campaign ends with the 47th second', () => {
  const incident = spiderCampaigns.find((campaign) => !campaign.record) as Campaign;
  expect(incident.id).toBe('forty-seven-seconds');
  const run = parseScenario(readFileSync(here('../projects/spiderwing/spiderwing.txt'), 'utf8')).records;

  const whole = campaignAt(incident, run, 47);
  expect(whole.state).toBe('ended');
  expect(whole.endedAt).toBe(47);
  expect(whole.met).toBe(5);
  expect(whole.failed).toBe(false);

  // The reading the operator missed is the start of the campaign, and the evasion is inside its window.
  expect(whole.startedAt).toBe(1);
  expect(whole.objectives.find((each) => each.objective.id === 'evaded')?.state).toBe('met');
});

test('a campaign over its own run is read whole, at the end of that run', () => {
  const patrol = spiderCampaigns.find((campaign) => campaign.id === 'night-patrol') as Campaign;
  expect(patrol.record).toBe('projects/spiderwing/spiderwing-patrol.txt');
  const run = parseScenario(readFileSync(here('../projects/spiderwing/spiderwing-patrol.txt'), 'utf8')).records;
  const end = run[run.length - 1].at;

  const whole = campaignAt(patrol, run, end);
  expect(whole.state).toBe('ended');
  expect(whole.met).toBe(3);
  expect(whole.failed).toBe(false);

  // Before the run reaches the fact its start condition names, the campaign is pending, which is what the line shows a
  // run the board is not walking until that run is read to its end.
  expect(campaignAt(patrol, run, 0).state).toBe('pending');
});

test('a campaign run that is not a path is refused by the proof', () => {
  const bad = proof([{ id: 'one', title: 'one', record: '', start: { fact: 'a' }, end: { fact: 'b' } }]);
  expect(bad.ok).toBe(false);
  if (!bad.ok) expect(bad.issues.map((issue) => issue.path)).toContain('campaigns[0].record');
});
