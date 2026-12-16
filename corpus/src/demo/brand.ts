import type { Brand } from '@ssccsorg/skene-frame';
import { brand } from '../brand';

// What the board this build draws says about the deployment. A demonstration speaks for itself and a corpus is not one, so
// a board that states its own lines stands under them rather than under a demonstration's.
const deployed = JSON.parse((import.meta.env.VITE_DEPLOY as string | undefined) || '{}') as { about?: string[] };

// What the bar and the card say about this deployment.
//
// The screen is one reading of a record, so it says what it is rather than leaving a reader to take it for the engine,
// for the product, or for measured data. The mark and the name stay the product's: the demonstration is the same
// surface, and what differs is the host it stands over.
export const demoBrand: Brand = {
  ...brand,
  status: 'read-only',
  note: '',
  // What a reader is looking at, in the order that answers it: the infrastructure, this view's relation to it, what draws
  // it, what a project is, which domains the board holds, and the one chain the board demonstrates. The last line is the
  // notice CCP's terms ask for wherever EVE data is shown, and the capture behind it is a real read.
  about: deployed.about ?? [
    'Ktema is the layer underneath: state as immutable records, each addressed by a coordinate, and every fact attributed to the entity that wrote it.',
    'Delta is the interfacing system over them: one cockpit whose board is the projects a deployment holds. This is its demonstration build, read-only from a committed board, with no device, agent or model connected.',
    'Skene draws it. Delta supplies the brand, the board and the host, so the product and this demonstration are one surface.',
    'A project is one record model: a status, a place whose units carry a kind, the abilities they can be asked for and a position, a story clock, and the run the engine executed. A person carries a role where a machine carries abilities. Ten are on the board and the shape holds in all of them.',
    'The domains are fictional installations: a production cell, a glucose pump, a brake ECU, a relief flight, an irrigated field, a workspace, an array of nine, a villa lift, a hexapod, and a midnight delivery.',
    'Each demonstrates one chain: a device observes, a constraint bounded the judgement, work is declared, someone takes it and writes their own record, and the result is a fact.',
  ],
};
