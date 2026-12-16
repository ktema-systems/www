import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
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

// The board this build carries. Corpus Space is the only board this viewer draws; the path stays relative to the
// project root because the runs a board names are copied from there.
const board = process.env.DELTA_BOARD ?? 'projects/corpus.json';

// The board's own declaration: the spec the set names itself in, which is where its words and the deployment it is
// published as are stated.
const declared = JSON.parse(readFileSync(here(`./${board.replace(/\.json$/, '.board.json')}`), 'utf8')) as {
  brand?: string;
  vocabulary?: unknown;
  deploy?: { title?: string; about?: string[] };
};

// The name the build goes by. Empty is the platform's own, so a deployment names itself rather than editing the app.
const brand = process.env.DELTA_BRAND ?? (typeof declared.brand === 'string' ? declared.brand : '');

// What a board calls its own things: the words a reader sees where the frame's would be another product's. A corpus holds
// subjects where a cockpit holds machines, and a set that says so is a different reading of this application rather than
// a second one. Empty is the frame's own words, which is every board that names none.
const vocabulary = declared.vocabulary ?? {};

// The deployment the board is published as. It names the page's title and what the deployment says about itself, so a
// board that is a product's own surface does not stand under the demonstration's words.
const deployed = declared.deploy ?? {};

// The project a bare address opens on. The board names it rather than an entry, so no source file carries a project's
// own name and a board exported without that project fails at assembly instead of at the first paint.
const opens = (JSON.parse(readFileSync(here(`./${board}`), 'utf8')) as { opens?: string }).opens ?? '';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    boardIntoBuild({ board }),
  ],
  define: {
    // Which project the demonstration opens on, and empty in a product build that has no shelf to open on.
    'import.meta.env.VITE_OPENS': JSON.stringify(opens),
    // The board a deployment ships, empty when it is the frame's own name. A host that names it reads that file and the
    // runs it names, which is what lets one build serve a set rather than the exhibition alone.
    'import.meta.env.VITE_BOARD': JSON.stringify(board),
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
    outDir: 'dist-demo',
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
