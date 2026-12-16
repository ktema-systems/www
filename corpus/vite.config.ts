import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { execFileSync, spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import type { ServerResponse } from 'node:http';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Connect, Plugin } from 'vite';
import { boardIntoBuild } from '@ssccsorg/skene-frame/tools/vite-board.mjs';
import { SKENE_CHUNK_LIMIT, SKENE_DEDUPE, skeneChunks } from '@ssccsorg/skene-frame/tools/vite-chunks.mjs';

const here = (path: string) => fileURLToPath(new URL(path, import.meta.url));

// The demo's footage is held on a bucket that serves no CORS header, and WebGL will not upload a video the
// canvas cannot read back: with `crossOrigin="anonymous"` the load fails outright. The dev server hands the
// two files out of its own origin instead, which is what makes them uploadable to a texture. A packaged build
// wants the bucket's own CORS policy, or the files served beside the assets.
const FOOTAGE = 'https://pub-dc90fe2d3f7f431897f3c088a1130e0c.r2.dev';
const media = {
  '/media': {
    target: FOOTAGE,
    changeOrigin: true,
    rewrite: (path: string) => path.replace(/^\/media/, ''),
  },
};

// A volume on this host, read through the shell. The dev server is the only process here that can spawn it, so the
// window asks this endpoint for the run and never learns a path, a command or the engine's own envelope. The
// preview server answers the same way, because a built app over a volume is the same question.
function recordsVolume(volume: string): Plugin {
  const bin = process.env.KLET_BIN ?? '';

  const answer = (status: number, body: unknown, res: ServerResponse) => {
    res.statusCode = status;
    res.setHeader('content-type', 'application/json');
    res.end(JSON.stringify(body));
  };

  const handler = (_request: Connect.IncomingMessage, res: ServerResponse) => {
    if (!volume) {
      answer(404, { error: 'KLET_VOLUME is not set, so there is no volume to read' }, res);
      return;
    }
    if (!bin) {
      answer(404, { error: 'KLET_BIN is not set, so there is no shell to read the volume' }, res);
      return;
    }
    const child = spawn(bin, ['records', '--volume', volume], {
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let out = '';
    let err = '';
    child.stdout.on('data', (chunk) => {
      out += chunk;
    });
    child.stderr.on('data', (chunk) => {
      err += chunk;
    });
    child.on('error', (error) => {
      if (!res.writableEnded) {
        answer(500, { error: `the shell did not start: ${error.message}` }, res);
      }
    });
    child.on('close', (code) => {
      if (res.writableEnded) return;
      if (code !== 0) {
        answer(500, { error: err.trim() || `klet records exited ${code}` }, res);
        return;
      }
      // The shell answers with one JSON object, so this endpoint passes it through and holds no shape of its own.
      try {
        res.statusCode = 200;
        res.setHeader('content-type', 'application/json');
        res.setHeader('cache-control', 'no-store');
        res.end(JSON.stringify(JSON.parse(out)));
      } catch (error) {
        answer(
          500,
          { error: `the shell's answer is not JSON: ${error instanceof Error ? error.message : String(error)}` },
          res,
        );
      }
    });
  };

  return {
    name: 'record-volume',
    configureServer(server) {
      server.middlewares.use('/records', handler);
    },
    configurePreviewServer(server) {
      server.middlewares.use('/records', handler);
    },
  };
}

const volume = process.env.KLET_VOLUME ?? '';

/**
 * The version the frame shows beside the name.
 *
 * A version nobody stamps is a placeholder, so the build stamps the commit it was made from: the date the commit landed,
 * as `yymmdd`, and the commit's own short hash. A build with no commit to read, which is one made from a tarball, names
 * its own with `DELTA_VERSION` rather than showing a stamp that belongs to no commit.
 */
function buildVersion(): string {
  const given = process.env.DELTA_VERSION?.trim();
  if (given) return given;
  const stamped = execFileSync('git', ['log', '-1', '--format=%cd %h', '--date=format:%y%m%d'], {
    cwd: here('./'),
    encoding: 'utf8',
  }).trim();
  const [date, hash] = stamped.split(' ');
  if (!/^\d{6}$/.test(date ?? '') || !/^[0-9a-f]{4,}$/i.test(hash ?? '')) {
    throw new Error(`the build has no version: git answered "${stamped}", so set DELTA_VERSION`);
  }
  return `${date}+${hash}`;
}

const version = buildVersion();

// The demonstration is the same application built to a host with no stack. It is one switch rather than a second
// configuration file, so a change to the product cannot leave the demonstration building a different application.
const demo = process.env.DELTA_DEMO === '1';

// The board this build carries. A deployment names a board rather than editing the application, so the exhibition and a
// customer are the same app over two boards; the path stays relative to the project root because the runs a board names
// are copied from there.
const board = process.env.DELTA_BOARD ?? 'projects.json';

// The name the build goes by. Empty is the platform's own, so a deployment names itself rather than editing the app.
const brand = process.env.DELTA_BRAND ?? '';

// The board's own declaration: the spec a set names itself in, which is where its words and the deployment it is
// published as are stated. The exhibition's is `projects/board.json`, and the demonstration is what a board that names
// none is published as.
const declared = JSON.parse(
  readFileSync(
    here(board === 'projects.json' ? './projects/board.json' : `./${board.replace(/\.json$/, '.board.json')}`),
    'utf8',
  ),
) as { vocabulary?: unknown; deploy?: { title?: string; about?: string[] } };

// What a board calls its own things: the words a reader sees where the frame's would be another product's. A corpus holds
// subjects where a cockpit holds machines, and a set that says so is a different reading of this application rather than
// a second one. Empty is the frame's own words, which is every board that names none.
const vocabulary = declared.vocabulary ?? {};

// The deployment the board is published as. It names the page's title and what the deployment says about itself, so a
// board that is a product's own surface does not stand under the demonstration's words.
const deployed = declared.deploy ?? {};

// The project a bare demonstration address opens on. The board names it rather than an entry, so no source file carries a
// project's own name and a board exported without that project fails at assembly instead of at the first paint.
const opens = demo
  ? ((JSON.parse(readFileSync(here(`./${board}`), 'utf8')) as { opens?: string }).opens ?? '')
  : '';

/** The title the static build's page carries, which is the demonstration's where the board names none. */
const PAGE_TITLE = deployed.title ?? 'Delta | Ktema Systems Demo Center';

/**
 * The page, taken over by the demonstration.
 *
 * One page serves both builds, so the entry and the title are the only two things a demonstration changes. Doing it
 * here rather than in a second HTML file keeps them from drifting, and a page that no longer carries either string is
 * a build failure rather than a demonstration that ships the product's title. The title is the deployment's, because a
 * board that is a product's own surface is published under its own name.
 */
function demonstrationPage(): Plugin {
  return {
    name: 'the-demonstration-page',
    // `pre`, because the script tag is what the build resolves as its entry: a transform that ran after that would rewrite
    // a page whose bundle had already been chosen, which builds the product and calls it a demonstration.
    transformIndexHtml: {
      order: 'pre',
      handler: (html) => {
        const next = html
          .replace('<title>Delta</title>', `<title>${PAGE_TITLE}</title>`)
          .replace('/src/main.tsx', '/src/demo/main.tsx');
        if (!next.includes(`<title>${PAGE_TITLE}</title>`) || next.includes('/src/main.tsx')) {
          throw new Error('the demonstration could not take the page over: the entry or the title moved');
        }
        return next;
      },
    },
  };
}

// A device's picture carries a token, so the address that holds it is not in the sources. The dev
// server reads this host's own device directory and serves it under the name the app asks for. A
// build has none, and a view keeps the address its project declared.
const DEVICE_VIEWS = join(homedir(), '.kletos', 'devices', 'views.json');

const devices: Plugin = {
  name: 'device-views',
  configureServer(server) {
    server.middlewares.use('/devices.local.json', (_request, res: ServerResponse) => {
      void readFile(DEVICE_VIEWS, 'utf8')
        .then((text) => {
          res.statusCode = 200;
          res.setHeader('content-type', 'application/json');
          res.setHeader('cache-control', 'no-store');
          res.end(text);
        })
        .catch(() => {
          res.statusCode = 404;
          res.setHeader('content-type', 'application/json');
          res.end('{}');
        });
    });
  },
  configurePreviewServer(server) {
    server.middlewares.use('/devices.local.json', (_request, res: ServerResponse) => {
      void readFile(DEVICE_VIEWS, 'utf8')
        .then((text) => {
          res.statusCode = 200;
          res.setHeader('content-type', 'application/json');
          res.setHeader('cache-control', 'no-store');
          res.end(text);
        })
        .catch(() => {
          res.statusCode = 404;
          res.setHeader('content-type', 'application/json');
          res.end('{}');
        });
    });
  },
};

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    boardIntoBuild({ board }),
    recordsVolume(volume),
    devices,
    ...(demo ? [demonstrationPage()] : []),
  ],
  // The client asks whether a volume was given, and not where it is: the path stays with the server. A demonstration
  // carries no volume even where the developer's shell names one, because it has no server to ask.
  define: {
    'import.meta.env.VITE_RECORDS': JSON.stringify(volume && !demo ? '1' : ''),
    // The development launcher starts the sim beside the dev server, and only what it starts may dial it. A build made
    // without this is one that draws its own files and asks nothing of the reader's machine.
    'import.meta.env.VITE_SIM': JSON.stringify(process.env.DELTA_SIM === '1' ? '1' : ''),
    // Which project the demonstration opens on, and empty in a product build that has no shelf to open on.
    'import.meta.env.VITE_OPENS': JSON.stringify(opens),
    // The board a deployment ships, empty when it is the frame's own name. A host that names it reads that file and the
    // runs it names, which is what lets one build serve a set rather than the exhibition alone.
    'import.meta.env.VITE_BOARD': JSON.stringify(board === 'projects.json' ? '' : board),
    // The name a deployment goes by, empty when it is the platform's own.
    'import.meta.env.VITE_BRAND': JSON.stringify(brand),
    // The site whose pages this board frames. A local run names the center it is serving; the published center falls
    // back to the demonstration's own address.
    'import.meta.env.VITE_SITE_URL': JSON.stringify(process.env.DELTA_SITE ?? ''),
    // The words the board calls its own things by, empty when it names none and the frame's own apply.
    'import.meta.env.VITE_VOCABULARY': JSON.stringify(JSON.stringify(vocabulary)),
    // The deployment the board declares, which the static build says about itself.
    'import.meta.env.VITE_DEPLOY': JSON.stringify(JSON.stringify(deployed)),
    // The commit this build was made from, so the version beside the name is the build and not a number kept by hand.
    'import.meta.env.VITE_VERSION': JSON.stringify(version),
  },
  // One React for the frame and this application. The frame declares React as a peer, so a second copy is the failure
  // this prevents; the rest of the frame's dependencies resolve from its own checkout.
  resolve: { dedupe: SKENE_DEDUPE },
  // MapLibre's worker is resolved from its own package directory. Vite's dependency pre-bundling rewrites the module into
  // `.vite/deps`, where that relative worker path does not exist, so the map draws tiles and a DOM pin but never loads a
  // GeoJSON source such as the route. Serving the package as it ships is what keeps the worker and the map in one place.
  optimizeDeps: { exclude: ['maplibre-gl'] },
  server: {
    port: Number(process.env.DELTA_PORT ?? 5273),
    strictPort: true,
    proxy: media,
  },
  // A preview of the build serves the same two files the same way, so what is being looked at when the question
  // is how the built app behaves is the app and not a picture that failed to arrive.
  preview: {
    port: Number(process.env.DELTA_PORT ?? 5276),
    strictPort: true,
    proxy: media,
  },
  build: {
    // A demonstration is its own artifact beside the product's, so neither build can overwrite the other.
    outDir: demo ? 'dist-demo' : 'dist',
    emptyOutDir: true,
    // The warning guards against an application that has grown. The rest is two engines and the frame drawn with them,
    // each in its own file so a deploy does not make a reader fetch a renderer that did not change.
    chunkSizeWarningLimit: SKENE_CHUNK_LIMIT,
    rollupOptions: { output: { manualChunks: skeneChunks } },
  },
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
    // This deployment's rooms, installed before any suite runs: the board's projects declare the stack.
    setupFiles: ['tests/setup.ts'],
  },
});
