// Astro dev integration: keep the hub's corpus snapshot in step with the ktema checkout.
//
// Astro's dev watcher reloads the pages when the taken snapshot changes. This integration watches
// the corpus declarations and volume under KTEMA_DIR, so a change runs export.sh and tools/site.mjs
// take, rebuilds the Space preview, and lets the content layer and Vite reload the page. It runs
// only for the dev server; a build reads the committed snapshot.
import { spawn } from 'node:child_process';
import { existsSync, readFileSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const SITE = fileURLToPath(new URL('..', import.meta.url));
const INPUTS = [
  'corpus/vol',
  'corpus/assembly',
  'corpus/subjects.json',
  'corpus/depends.json',
  'corpus/properties.json',
  'corpus/coverage.json',
  'corpus/bench-model.json',
];
const DEBOUNCE_MS = 350;
const LOCK = join(SITE, '.corpus-watch.lock');
const LOCK_STALE_MS = 600_000;
const LOCK_WAIT_MS = 60_000;

function lockIsStale() {
  try {
    const age = Date.now() - statSync(LOCK).mtimeMs;
    if (age > LOCK_STALE_MS) return true;
    const pid = Number(readFileSync(LOCK, 'utf8').trim());
    if (!Number.isInteger(pid) || pid <= 0) return age > 5000;
    try {
      process.kill(pid, 0);
      return false;
    } catch (error) {
      return error.code !== 'EPERM' && age > 2000;
    }
  } catch {
    return false;
  }
}

// Two dev servers over one tree would otherwise export and take into the same files at once.
async function acquireLock() {
  const deadline = Date.now() + LOCK_WAIT_MS;
  for (;;) {
    try {
      writeFileSync(LOCK, `${process.pid}\n`, { flag: 'wx' });
      return true;
    } catch (error) {
      if (error.code !== 'EEXIST') throw error;
      try {
        if (lockIsStale()) {
          unlinkSync(LOCK);
          continue;
        }
      } catch {
        continue;
      }
      if (Date.now() >= deadline) return false;
      await new Promise((done) => setTimeout(done, 100));
    }
  }
}

function releaseLock() {
  try {
    if (readFileSync(LOCK, 'utf8').trim() === String(process.pid)) unlinkSync(LOCK);
  } catch {
    // The lock is gone or was taken over; nothing this process owns to release.
  }
}

function run(command, args, cwd, env) {
  return new Promise((resolveRun, reject) => {
    const child = spawn(command, args, { cwd, env, stdio: ['ignore', 'pipe', 'pipe'] });
    let output = '';
    child.stdout.on('data', (chunk) => {
      output += chunk;
    });
    child.stderr.on('data', (chunk) => {
      output += chunk;
    });
    child.on('error', reject);
    child.on('close', (code) => {
      if (code === 0) {
        resolveRun(output);
        return;
      }
      const tail = output.trim().split('\n').slice(-4).join(' | ');
      reject(new Error(`${command} ${args.join(' ')} exited ${code}${tail ? `: ${tail}` : ''}`));
    });
  });
}

export function corpusWatch() {
  return {
    name: 'corpus-watch',
    hooks: {
      'astro:server:setup': async ({ server, refreshContent }) => {
        const ktema = resolve(SITE, process.env.KTEMA_DIR ?? '../ktema');
        if (!existsSync(join(ktema, 'corpus/assembly/export.sh'))) {
          server.config.logger.info(`corpus-watch: no ktema checkout at ${ktema}; watching nothing`);
          return;
        }

        const inputs = INPUTS.map((path) => join(ktema, path)).filter(existsSync);
        const isInput = (file) => {
          const path = resolve(file);
          return inputs.some((input) => path === input || path.startsWith(input + sep));
        };
        const logger = server.config.logger;
        const reload = () => (server.ws ?? server.hot)?.send({ type: 'full-reload' });

        let timer;
        let running = false;
        let queued = false;
        let stopped = false;

        async function sync() {
          if (running) {
            queued = true;
            return;
          }
          running = true;
          const started = Date.now();
          try {
            if (!(await acquireLock())) throw new Error('another corpus sync still holds the lock');
            try {
              logger.info('corpus-watch: exporting from ktema');
              await run('bash', ['corpus/assembly/export.sh'], ktema, process.env);
              await run(
                process.execPath,
                [join(SITE, 'tools/site.mjs'), 'take'],
                SITE,
                { ...process.env, CORPUS_SOURCE: join(ktema, '.build/corpus/export') },
              );
              try {
                await run(process.execPath, [join(SITE, 'tools/site.mjs'), 'viewer-build'], SITE, process.env);
              } catch (error) {
                logger.error(`corpus-watch: Space did not rebuild: ${error instanceof Error ? error.message : String(error)}`);
              }
              await refreshContent?.();
              reload();
              logger.info(`corpus-watch: synced in ${Date.now() - started} ms`);
            } finally {
              releaseLock();
            }
          } catch (error) {
            logger.error(`corpus-watch: ${error instanceof Error ? error.message : String(error)}`);
          } finally {
            running = false;
            if (queued && !stopped) {
              queued = false;
              schedule();
            }
          }
        }

        function schedule() {
          clearTimeout(timer);
          timer = setTimeout(() => {
            void sync();
          }, DEBOUNCE_MS);
        }

        const onChange = (file) => {
          if (!isInput(file)) return;
          logger.info(`corpus-watch: ${relative(ktema, file)} changed`);
          schedule();
        };

        if (process.env.CORPUS_SYNCED !== '1') await sync();

        for (const input of inputs) server.watcher.add(input);
        server.watcher.on('add', onChange);
        server.watcher.on('change', onChange);
        server.watcher.on('unlink', onChange);
        server.httpServer?.once('close', () => {
          stopped = true;
          clearTimeout(timer);
          server.watcher.off('add', onChange);
          server.watcher.off('change', onChange);
          server.watcher.off('unlink', onChange);
        });
        logger.info(`corpus-watch: watching ${inputs.length} source path(s) in ${ktema}`);
      },
    },
  };
}
