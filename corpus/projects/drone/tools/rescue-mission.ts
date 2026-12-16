// The island fire mission, written as the scenario the record plays.
//
// The mission is a recording: every reading, position, declaration, claim, and result is a line in the file, and the
// stream a client reads is that file played in order. The generator is here because the mission is thousands of records
// and its routes are arithmetic, not because the format is a second one: the file it writes is the same scenario the
// engine runs.
//
// The place is the Rescue Wing place. The fire is on the south-west island, the suppressant is loaded at the south-east
// depot, and the evacuation runs between the island shore and the harbour. The background telemetry keeps every unit
// writing while the mission moves the ones that have work.

import { writeFileSync } from 'node:fs';
import { parseScenario } from '@ssccsorg/skene-kernel';

type Line = { at: number; order: number; text: string };

const lines: Line[] = [];
const add = (at: number, text: string, order = 0) => lines.push({ at, order, text });

const DRONES = [
  'rescue-drone-1',
  'rescue-drone-2',
  'rescue-drone-3',
  'rescue-drone-7',
  'scout-drone-4',
  'scout-drone-5',
  'scout-drone-6',
  'thermal-drone-8',
  'thermal-drone-9',
  'relay-drone-10',
  'relay-drone-11',
  'relay-drone-12',
  'survey-drone-13',
  'survey-drone-14',
  'survey-drone-15',
  'photo-drone-16',
  'photo-drone-17',
  'photo-drone-18',
];
const GROUND = ['rover-1', 'rover-2', 'rover-3', 'crawler-4', 'crawler-5', 'crawler-6', 'hauler-7', 'hauler-8', 'hauler-9'];
const STATIONS = ['ground-station-1', 'ground-station-2', 'ground-station-3', 'harbour-1'];
const PEOPLE = ['ops-lead-1', 'spotter-2', 'analyst-3'];
const BOATS = ['usv-1', 'usv-2'];
const UNDERWATER = ['auv-1', 'auv-2'];

/** The part a unit writes its telemetry under. */
function partOf(id: string): string {
  if (id.startsWith('thermal')) return 'thermal';
  if (id.startsWith('relay')) return 'link';
  if (id.startsWith('survey')) return 'survey';
  if (id.startsWith('photo')) return 'photo';
  if (id.startsWith('scout')) return 'scout';
  if (id.startsWith('rescue')) return 'cargo';
  if (id.startsWith('usv')) return 'hull';
  if (id.startsWith('auv')) return 'sonar';
  if (id.startsWith('ground') || id.startsWith('harbour')) return 'link';
  if (id.startsWith('rover') || id.startsWith('crawler') || id.startsWith('hauler')) return 'track';
  if (id.startsWith('ops') || id.startsWith('spotter') || id.startsWith('analyst')) return 'note';
  return 'reading';
}

const reading = (at: number, unit: string, bytes = 48) => add(at, `write 1 ${bytes} ${unit}/${partOf(unit)} 0`, 2);
const position = (at: number, unit: string, x: number, y: number) => add(at, `position ${unit} ${x},${y}`, 1);
const fact = (at: number, name: string, origin: string, bytes = 48) => add(at, `fact ${name} ${bytes} ${origin}`, 0);
const hint = (at: number, name: string, content: string) => add(at, `hint ${name} ${content}`, 0);
const intent = (at: number, name: string, from: string, description: string) =>
  add(at, `intent ${name} ${from} ${description}`, -2);
const claim = (at: number, name: string, worker: string) => add(at, `claim ${name} ${worker}`, -1);
const conclude = (at: number, name: string, value: string) => add(at, `conclude ${name} ${value}`, 0);
const check = (at: number) => add(at, 'count 0', 9);

/** A route, with the unit's own reading written at every point it passes. */
function route(unit: string, from: [number, number], to: [number, number], start: number, end: number, steps: number) {
  for (let index = 0; index < steps; index += 1) {
    const reach = index / (steps - 1);
    const at = Math.round(start + (end - start) * reach);
    const x = Math.round((from[0] + (to[0] - from[0]) * reach) * 10) / 10;
    const y = Math.round((from[1] + (to[1] - from[1]) * reach) * 10) / 10;
    position(at, unit, x, y);
    if (index % 3 === 0) reading(at, unit);
  }
}

const fire: [number, number] = [95, 140];
const depot: [number, number] = [440, 150];
const harbour: [number, number] = [455, 162];
const islandShore: [number, number] = [125, 152];

// The background: every unit writes its own telemetry every ten seconds for the fifteen minutes of the mission.
for (let at = 0; at <= 900; at += 10) {
  for (const unit of [...DRONES, ...GROUND, ...STATIONS, ...PEOPLE, ...BOATS, ...UNDERWATER]) reading(at, unit);
}

// The detection.
fact(0, 'fire-reported', 'thermal-drone-8/thermal');
hint(30, 'wind-vector', 'wind=18kn,from=SW');
hint(32, 'keepout-fire', 'zone=island,clearance=200m');
route('thermal-drone-8', [176, 42], [150, 110], 0, 120, 13);
route('thermal-drone-8', [150, 110], fire, 130, 220, 10);
route('scout-drone-4', [111, 41], [130, 118], 30, 120, 10);
fact(120, 'fire-confirmed', 'scout-drone-4/scout');

// The declaration: one response, and the work it is made of.
intent(60, 'island-fire-response', 'fire-reported', 'suppress-the-island-fire');
claim(65, 'island-fire-response', 'ops-lead-1');
intent(70, 'relay-strait', 'fire-reported', 'hold-the-relay-over-the-strait');
claim(75, 'relay-strait', 'relay-drone-10');
intent(72, 'survey-perimeter', 'fire-reported', 'map-the-fire-perimeter');
claim(77, 'survey-perimeter', 'survey-drone-13');
intent(74, 'photo-record', 'fire-reported', 'document-the-island');
claim(79, 'photo-record', 'photo-drone-16');
intent(76, 'ground-line', 'fire-reported', 'secure-the-island-shore');
claim(81, 'ground-line', 'rover-1');
intent(78, 'supply-run', 'fire-reported', 'bring-suppressant-from-the-southeast');
claim(83, 'supply-run', 'hauler-7');
intent(80, 'evacuate-island', 'fire-reported', 'send-the-unmanned-boats');
claim(85, 'evacuate-island', 'usv-1');
intent(82, 'evacuate-second', 'fire-reported', 'second-boat-for-the-south-shore');
claim(87, 'evacuate-second', 'usv-2');
intent(84, 'medical-handoff', 'fire-reported', 'receive-the-evacuees-at-the-harbour');
claim(89, 'medical-handoff', 'analyst-3');

// The deployment.
route('relay-drone-10', [224, 21], [280, 95], 120, 240, 13);
route('survey-drone-13', [284, 32], [120, 120], 130, 280, 16);
route('survey-drone-13', [120, 120], [85, 120], 290, 340, 6);
route('survey-drone-13', [85, 120], [85, 160], 350, 400, 6);
route('survey-drone-13', [85, 160], [120, 160], 410, 460, 6);
route('survey-drone-13', [120, 160], [120, 120], 470, 520, 6);
route('photo-drone-16', [323, 21], [140, 135], 140, 300, 17);
route('photo-drone-16', [140, 135], [100, 145], 310, 370, 7);
route('rover-1', [215, 141], islandShore, 130, 280, 16);
route('rover-2', [264, 151], [120, 160], 140, 290, 16);
route('crawler-4', [317, 142], [125, 150], 150, 300, 16);
route('crawler-5', [363, 128], [135, 158], 160, 310, 16);
route('ops-lead-1', [256, 159], [430, 155], 120, 240, 13);
route('spotter-2', [297, 156], [120, 158], 130, 300, 18);
route('analyst-3', [364, 148], [450, 160], 140, 250, 12);

// The supply run from the southeast, and the boats that leave with the people.
route('hauler-7', [393, 150], depot, 120, 180, 7);
route('hauler-8', [442, 140], [455, 160], 130, 190, 7);
route('hauler-9', [482, 145], [455, 165], 140, 200, 7);
fact(190, 'supplies-at-harbour', 'hauler-7/cargo');
conclude(195, 'supply-run', 'supplies-delivered');

intent(196, 'air-drop-1', 'supplies-at-harbour', 'fly-the-first-load-to-the-fire');
claim(200, 'air-drop-1', 'rescue-drone-3');
intent(197, 'air-drop-2', 'supplies-at-harbour', 'fly-the-second-load-to-the-fire');
claim(205, 'air-drop-2', 'rescue-drone-7');
intent(198, 'air-drop-3', 'supplies-at-harbour', 'fly-the-third-load-to-the-fire');
claim(210, 'air-drop-3', 'rescue-drone-1');

route('rescue-drone-3', [304, 64], depot, 210, 330, 13);
route('rescue-drone-3', depot, fire, 340, 460, 13);
route('rescue-drone-3', fire, depot, 470, 590, 13);
route('rescue-drone-7', [483, 53], depot, 210, 300, 10);
route('rescue-drone-7', depot, [110, 140], 310, 430, 13);
route('rescue-drone-7', [110, 140], depot, 440, 560, 13);
route('rescue-drone-1', [71, 49], depot, 210, 390, 19);
route('rescue-drone-1', depot, [105, 135], 400, 520, 13);

conclude(435, 'air-drop-2', 'drop-2');
conclude(465, 'air-drop-1', 'drop-1');
conclude(525, 'air-drop-3', 'drop-3');

// The water the boats cross is swept before they commit to it, and the reading under the surface is a line of the
// mission like any other.
intent(86, 'sweep-approach', 'fire-reported', 'clear-the-approach-under-the-surface');
claim(91, 'sweep-approach', 'auv-1');
intent(87, 'sweep-second', 'fire-reported', 'sweep-the-second-approach');
claim(93, 'sweep-second', 'auv-2');
route('auv-1', [210, 166], [400, 168], 200, 380, 19);
route('auv-2', [390, 168], [250, 166], 220, 400, 19);
fact(390, 'approach-clear', 'auv-1/sonar');
conclude(395, 'sweep-approach', 'approach-clear');
fact(410, 'second-approach-clear', 'auv-2/sonar');
conclude(415, 'sweep-second', 'second-approach-clear');

route('usv-1', harbour, islandShore, 150, 330, 19);
route('usv-1', islandShore, harbour, 350, 530, 19);
route('usv-2', [470, 160], [135, 155], 170, 350, 19);
route('usv-2', [135, 155], [470, 160], 370, 550, 19);

fact(340, 'evacuees-aboard', 'usv-1/passengers');
fact(360, 'evacuees-second', 'usv-2/passengers');
fact(540, 'evacuees-safe', 'usv-1/passengers');
conclude(545, 'evacuate-island', 'evacuees-safe');
conclude(560, 'evacuate-second', 'evacuees-second');
fact(620, 'handoff-complete', 'analyst-3/note');
conclude(625, 'medical-handoff', 'handoff-complete');

fact(640, 'fire-contained', 'thermal-drone-8/thermal');
conclude(645, 'island-fire-response', 'fire-contained');
conclude(650, 'relay-strait', 'link-held');
conclude(655, 'survey-perimeter', 'perimeter-mapped');
conclude(660, 'photo-record', 'island-documented');
conclude(665, 'ground-line', 'shore-secured');

check(120);
check(300);
check(600);
check(900);

const header = `# Rescue Wing: Island Fire
#
# A fire on the south-west island. The suppressant is loaded at the south-east depot, the boats run between
# the island shore and the harbour, an underwater drone sweeps the approach, and every reading, position,
# declaration, claim, and result is a line in this file. The stream is the mission recording.
#
# Generated by projects/drone/tools/rescue-mission.ts.

seed 7
`;

const sorted = [...lines].sort((left, right) => left.at - right.at || left.order - right.order);
let body = header;
let at = -1;
for (const line of sorted) {
  if (line.at !== at) {
    body += `time ${line.at}\n`;
    at = line.at;
  }
  body += `${line.text}\n`;
}

// The checks are placeholders until the file can say how many facts it has at each of them.
const first = parseScenario(body);
let index = 0;
const filled = body
  .split('\n')
  .map((line) => (line.trim() === 'count 0' ? `count ${first.checks[index++]?.derived ?? 0}` : line))
  .join('\n');

const second = parseScenario(filled);
if (second.unknown.length) throw new Error(`the mission uses a verb the reader does not model: ${second.unknown.join(', ')}`);
for (const found of second.checks) {
  if (found.expected !== found.derived) {
    throw new Error(`the mission says ${found.expected} facts at ${found.at}s and reads ${found.derived}`);
  }
}

writeFileSync(new URL('../rescue-fire.txt', import.meta.url), filled);
console.log(`wrote ${second.records.length} records, ${second.checks.length} checks`);
