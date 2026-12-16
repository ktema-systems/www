// The stack room, installed where it is written.
//
// A room belongs to the deployment that answers it, so the frame's register starts with the sim alone and this is the
// one line that adds Delta's. It is its own module because the host is heavier than the register: a test that only
// needs the room to exist imports this, and nothing here reaches a component.

import { registerRoom } from '@ssccsorg/skene-frame';
import { stackRoom } from './stack-room';

registerRoom('stack', stackRoom);
