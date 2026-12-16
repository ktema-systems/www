// What a page asks for, as the browser sees it.
//
// The page is watched over the DevTools protocol: every request it makes, and what it left behind in the resource
// timing buffer. A page that reaches another origin, or a loopback address on the reader's own machine, shows here.
//
//   node tools/probe-demo.mjs https://ktema-demo.pages.dev/
//
// It launches a local Chrome, reads one page, prints what it found, and closes the browser.

import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const TARGET = process.argv[2] || 'https://ktema-demo.pages.dev/';
const PORT = 9333;
const WAIT = Number(process.argv[3] || 9000);
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

const chrome = spawn(CHROME, [
  '--headless=new',
  '--remote-debugging-port=' + PORT,
  '--user-data-dir=' + mkdtempSync(join(tmpdir(), 'cdp-')),
  '--no-first-run',
  'about:blank',
]);

async function firstPage() {
  for (let attempt = 0; attempt < 40; attempt += 1) {
    try {
      const answer = await fetch('http://127.0.0.1:' + PORT + '/json/list');
      const pages = await answer.json();
      if (pages.length) return pages[0].webSocketDebuggerUrl;
    } catch {
      // Not listening yet.
    }
    await sleep(250);
  }
  throw new Error('the browser did not answer');
}

const socket = new WebSocket(await firstPage());
let next = 1;
const call = (method, params = {}) =>
  new Promise((done) => {
    const id = next++;
    const hear = (event) => {
      const message = JSON.parse(event.data);
      if (message.id !== id) return;
      socket.removeEventListener('message', hear);
      done(message.result);
    };
    socket.addEventListener('message', hear);
    socket.send(JSON.stringify({ id, method, params }));
  });

socket.addEventListener('message', (event) => {
  const message = JSON.parse(event.data);
  if (message.method === 'Network.requestWillBeSent') {
    console.log('request ' + message.params.request.url);
  }
});

await new Promise((done) => socket.addEventListener('open', done));
for (const domain of ['Network.enable', 'Runtime.enable', 'Page.enable']) await call(domain);
await call('Page.navigate', { url: TARGET });
await sleep(WAIT);

const asked = await call('Runtime.evaluate', {
  expression: `JSON.stringify({
    title: document.title,
    width: innerWidth,
    notice: (() => { const one = document.querySelector('[data-region="narrow"]'); return one ? getComputedStyle(one).display : 'absent'; })(),
    away: performance.getEntriesByType('resource').map((one) => one.name).filter((name) => !name.startsWith(location.origin)),
    text: (document.body.innerText || '').replace(/\\s+/g, ' ').slice(0, 260),
  })`,
  returnByValue: true,
});
console.log('\n== the page, wide');
console.log(asked.result.value);

// A phone is the width the notice is about, so the same page is measured there rather than trusted to a class name. The
// larger widths are the ones the notice must leave.
for (const width of [390, 900, 1280]) {
  await call('Emulation.setDeviceMetricsOverride', { width, height: 844, deviceScaleFactor: 2, mobile: width < 768 });
  await sleep(800);
  const measured = await call('Runtime.evaluate', {
    expression: `(() => {
      const one = document.querySelector('[data-region="narrow"]');
      return innerWidth + ' | ' + (one ? getComputedStyle(one).display : 'absent');
    })()`,
    returnByValue: true,
  });
  console.log('width ' + measured.result.value);
}

socket.close();
chrome.kill('SIGKILL');
process.exit(0);
