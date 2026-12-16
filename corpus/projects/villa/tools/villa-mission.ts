// The Villa La Vigie emergency lift, written as the scenario the record plays.
//
// The family is at the villa above Roquebrune-Cap-Martin. The chairman's mother collapses during the evening, Delta's
// emergency feature calls the nearest lift, and a helicopter, two escort drones, and a rescue robot answer. The record is
// the whole of what happened: the declaration, the scan, the hospital's preparation, and the flight to Monaco.

import { writeFileSync } from 'node:fs';
import { parseScenario } from '@ssccsorg/skene-kernel';

type Line = { at: number; order: number; text: string };

const lines: Line[] = [];
const add = (at: number, text: string, order = 0) => lines.push({ at, order, text });

const PEOPLE = ['chairman-lee', 'family-1', 'mother-1'];
const AIR = ['medevac-heli-1', 'medevac-drone-1', 'escort-drone-1', 'escort-drone-2'];
const GROUND = ['rescue-robot-1', 'villa-ops'];
const HOSPITAL = ['hospital-1'];

/** The part a unit writes its telemetry under. */
function partOf(id: string): string {
  if (id === 'mother-1') return 'vitals';
  if (id.startsWith('medevac-heli')) return 'rotor';
  if (id.startsWith('medevac-drone')) return 'cargo';
  if (id.startsWith('escort')) return 'escort';
  if (id === 'rescue-robot-1') return 'scanner';
  if (id === 'hospital-1') return 'link';
  if (id === 'villa-ops') return 'note';
  return 'note';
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

// The villa is east of Monaco on the coast, so the lift runs west into the city: the place's x grows with longitude.
const villa: [number, number] = [438, 58];
const hospital: [number, number] = [82, 118];

// The background: every unit writes its own telemetry every ten seconds for the ten minutes of the lift.
for (let at = 0; at <= 600; at += 10) {
  for (const unit of [...PEOPLE, ...AIR, ...GROUND, ...HOSPITAL]) reading(at, unit);
}

// The evening at the villa.
fact(0, 'emergency-reported', 'villa-ops/note');
hint(2, 'patient-collapse', 'patient=mother-1,state=unresponsive');
hint(4, 'villa-location', 'place=Villa La Vigie,Roquebrune-Cap-Martin,lat=43.75126,lon=7.44527');
hint(6, 'delta-emergency', 'mode=medical-lift,clearance=priority');
fact(8, 'delta-emergency-active', 'villa-ops/note');

// The declaration and the units that answer it.
intent(10, 'emergency-lift', 'emergency-reported', 'lift-the-patient-to-the-nearest-cardiac-centre');
claim(12, 'emergency-lift', 'villa-ops');
intent(14, 'escort-the-lift', 'emergency-reported', 'hold-a-corridor-over-the-coast-road');
claim(16, 'escort-the-lift', 'escort-drone-1');
intent(18, 'scan-the-patient', 'emergency-reported', 'ride-the-lift-down-scan-and-report');
claim(20, 'scan-the-patient', 'rescue-robot-1');

// The hospital is chosen by the patient's condition and the distance, not by the villa.
hint(22, 'hospital-choice', 'facility=Monaco Cardiothoracic Centre,cardiac=ready,lat=43.73790,lon=7.42492');
fact(24, 'hospital-alerted', 'hospital-1/link');

// The lift leaves the hospital with the rescue robot aboard and crosses to the villa. The robot's positions are the
// lift's own, because it is riding and not flying itself. The drones fly the same crossing in formation, each on its own
// line beside the lift, so the four machines read as one group rather than as four separate jumps.
fact(28, 'lift-launched', 'medevac-heli-1/rotor');
fact(28, 'robot-boarded', 'rescue-robot-1/scanner');
route('medevac-heli-1', hospital, villa, 28, 70, 30);
route('rescue-robot-1', hospital, villa, 28, 70, 30);
route('medevac-drone-1', [82, 114], [438, 54], 28, 70, 30);
route('escort-drone-1', [82, 108], [438, 48], 28, 70, 30);
route('escort-drone-2', [82, 128], [438, 68], 28, 70, 30);

// The robot descends at the villa, scans the mother, and the scan reaches the hospital before the patient does.
fact(72, 'heli-at-villa', 'medevac-heli-1/rotor');
fact(74, 'robot-down', 'rescue-robot-1/scanner');
fact(78, 'patient-scanned', 'rescue-robot-1/scanner');
hint(79, 'vitals', 'hr=118,bp=92/58,spo2=89,rhythm=afib');
fact(80, 'scan-reported', 'hospital-1/link');
fact(84, 'hospital-ready', 'hospital-1/link');
hint(86, 'receiving-team', 'cardiology=ready,icu=ready');

// The lift leaves the villa with the patient and the robot aboard, and the robot's positions are the lift's again.
fact(88, 'lift-airborne', 'medevac-heli-1/rotor');
fact(88, 'robot-aboard', 'rescue-robot-1/scanner');
route('medevac-heli-1', villa, hospital, 88, 170, 40);
route('rescue-robot-1', villa, hospital, 88, 170, 40);
route('mother-1', villa, hospital, 88, 170, 40);
route('medevac-drone-1', [438, 54], [82, 114], 88, 170, 40);
route('escort-drone-1', [438, 48], [82, 108], 88, 170, 40);
route('escort-drone-2', [438, 68], [82, 128], 88, 170, 40);

// The arrival and the handoff.
fact(170, 'patient-arrived', 'hospital-1/link');
conclude(172, 'emergency-lift', 'patient-arrived');
conclude(174, 'scan-the-patient', 'scan-reported');
fact(176, 'treatment-started', 'hospital-1/link');
conclude(186, 'escort-the-lift', 'corridor-held');
fact(190, 'lift-complete', 'hospital-1/link');

check(80);
check(170);
check(600);

const header = `# Villa La Vigie: Emergency Lift
#
# A family evening above Roquebrune-Cap-Martin. The chairman's mother collapses, Delta's emergency feature calls the
# nearest lift, and a helicopter, two escort drones, a lift drone, and a rescue robot answer. The lift comes from the
# hospital with the rescue robot aboard; the robot descends at the villa, scans the mother, and rides back with her,
# so the scan reaches the hospital before the patient does. Every reading, position, declaration, claim, and result is
# a line in this file.
#
# Generated by projects/villa/tools/villa-mission.ts.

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

writeFileSync(new URL('../villa-vigie.txt', import.meta.url), filled);
console.log(`wrote ${second.records.length} records, ${second.checks.length} checks`);
