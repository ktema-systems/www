// Runs ESLint with --fix on source files changed during `astro dev`, so safe fixes land
// immediately and remaining problems print in the dev terminal. Builds stay read-only.
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const eslintBin = path.join(root, 'node_modules', 'eslint', 'bin', 'eslint.js');
const CODE = /\.(?:astro|tsx?|mjs|js)$/;
const IGNORED = /(?:^|\/)(?:node_modules|dist|blog-dist|hub-dist|\.astro|\.sdbtmp_cache|\.rumdl_cache)(?:\/|$)/;

export function astroLint() {
  return {
    name: 'ktema-lint',
    apply: 'serve',
    configureServer(server) {
      if (!existsSync(eslintBin)) return;
      for (const dir of ['home', 'hub', 'blog', 'lib', 'packages', 'tools', 'space/src']) {
        server.watcher.add(path.join(root, dir));
      }
      const pending = new Map();

      const run = (file) => {
        pending.delete(file);
        const relative = path.relative(root, file);
        const child = spawn(process.execPath, [eslintBin, '--fix', file], { cwd: root });
        let output = '';
        child.stdout.on('data', (chunk) => (output += chunk));
        child.stderr.on('data', (chunk) => (output += chunk));
        child.on('close', (code) => {
          if (output.trim()) console.error(`[lint] ${relative}\n${output.trimEnd()}`);
          else if (code !== 0) console.error(`[lint] ${relative}: eslint failed`);
        });
      };

      server.watcher.on('change', (file) => {
        if (!file.startsWith(root + path.sep) || IGNORED.test(file) || !CODE.test(file)) return;
        clearTimeout(pending.get(file));
        pending.set(file, setTimeout(() => run(file), 80));
      });
    },
  };
}
