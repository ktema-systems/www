// The dev loop: the app, and the room it is answered by.
//
// The record is read from the project's own file, so the board draws without anything on this host. The room is not:
// a turn goes to whichever channel answers for the project, and the sim is that channel for every bundle the
// demonstration carries. Started apart, the app comes up looking finished and answers nothing, which is a fault that
// reads as the app's rather than as a missing process.
//
// So the room is started with the app and stopped with it. A sim that cannot start is not the dev server's failure:
// the board is still the board, the frame still says the room is unreachable, and a second sim beside one already
// running is the ordinary case of a window opened twice.
import { execFileSync, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = (path) => fileURLToPath(new URL(path, import.meta.url));
const bin = (name) => here(`../node_modules/.bin/${name}`);
const appDir = here('..');

// A run that finds the port held by a server this checkout left behind takes it back. Anything else is named and left
// alone, because a second checkout is a reason to stop rather than a process to kill.
const PORT = Number(process.env.DELTA_PORT ?? (process.argv.includes('preview') ? 5276 : 5273));

function listening(port) {
  try {
    return execFileSync('lsof', ['-ti', `tcp:${port}`, '-sTCP:LISTEN'], { encoding: 'utf8' })
      .trim()
      .split('\n')
      .filter(Boolean);
  } catch {
    return [];
  }
}

function commandOf(pid) {
  try {
    return execFileSync('ps', ['-o', 'command=', '-p', pid], { encoding: 'utf8' }).trim();
  } catch {
    return '';
  }
}

for (const pid of listening(PORT)) {
  const command = commandOf(pid);
  if (!command.includes(appDir)) {
    console.error(`port ${PORT} is held by ${pid}: ${command}`);
    console.error(`stop it, or name another port: DELTA_PORT=<port> ./run.sh --delta --web`);
    process.exit(1);
  }
  console.log(`port ${PORT} was held by ${pid}, a server this checkout left behind; stopping it`);
  try {
    process.kill(Number(pid), 'SIGTERM');
  } catch {
    // The process left between the listing and the signal, which is the outcome this wanted.
  }
  for (let wait = 0; wait < 20 && listening(PORT).length > 0; wait += 1) {
    execFileSync('sleep', ['0.1']);
  }
}

const room = spawn(bin('tsx'), [here('./sim-server.ts')], { stdio: 'inherit' });
room.on('error', (error) => console.warn('the room did not start', error));
room.on('exit', (code) => {
  if (code) console.warn(`the room exited with ${code}; the board still draws and no turn is answered`);
});

// The application dials the sim only when it is the launcher that says a sim is running. A build made outside this
// script has no room and asks the reader's machine for nothing, which is what a demo is.
const app = spawn(bin('vite'), process.argv.slice(2), {
  stdio: 'inherit',
  env: { ...process.env, DELTA_SIM: '1' },
});
app.on('exit', (code) => {
  room.kill();
  process.exit(code ?? 0);
});
// A signal that reaches this process has to reach the room, or a killed dev server leaves a listener on the port.
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    room.kill();
    app.kill(signal);
  });
}
