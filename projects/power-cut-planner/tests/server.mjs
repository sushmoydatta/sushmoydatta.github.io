// The local server must drop requests that the page has given up on, and keep answering the others.
import { spawn } from 'node:child_process';
import { demoSites } from '../dist/shared/demo.js';
import { makeSites } from './cases.mjs';
const port = 48751, url = `http://127.0.0.1:${port}`, wait = ms => new Promise(r => setTimeout(r, ms));
const server = spawn(process.execPath, ['dist/server/server.js'], { env: { ...process.env, PORT: port }, stdio: ['ignore', 'pipe', 'inherit'] });
const post = (body, signal) => fetch(url + '/api/run', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal }).then(r => r.json());
const check = (ok, text) => { console.log((ok ? 'ok   ' : 'FAIL ') + text); if (!ok) process.exitCode = 1; };
try {
  await new Promise(r => server.stdout.once('data', r));
  const heavy = { settings: { pgs: 10, vehicles: 5 }, sites: makeSites(100), log: [], only: 'whatif' }, light = { settings: {}, sites: demoSites.slice(0, 3), log: [] };
  await post(light);
  for (let i = 0; i < 5; i++) { const c = new AbortController(), p = post(heavy, c.signal).catch(() => {}); await wait(100); c.abort(); await p; }
  let t = performance.now(); const a = await Promise.race([post({ ...light, only: 'whatif' }), wait(20000)]);
  check(a?.ok, `a new request is answered after five dropped ones (${((performance.now() - t) / 1000).toFixed(1)} s)`);
  const c = new AbortController(), p = post(heavy, c.signal).catch(() => {}); await wait(100);
  t = performance.now(); const b = await Promise.race([post(light), wait(20000)]); const s = (performance.now() - t) / 1000;
  check(b?.ok && s < 3, `a plan does not wait for a running what-if (${s.toFixed(1)} s)`); c.abort(); await p;
  const bad = await post({ settings: 5, sites: 7 }), good = await post(light); check(!bad.ok && good.ok, 'a bad request is reported and the next one still works');
} finally { server.kill(); }
process.exit(); // do not wait for unused timers
