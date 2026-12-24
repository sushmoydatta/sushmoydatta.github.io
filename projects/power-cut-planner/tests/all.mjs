// Runs every test. The browser and speed tests measure time, so they run alone after the others.
import { spawn } from 'node:child_process';
const go = f => new Promise(done => { let out = '', t = Date.now(); const p = spawn(process.execPath, ['tests/' + f]); p.stdout.on('data', d => out += d); p.stderr.on('data', d => out += d);
  p.on('exit', code => { console.log(`\n${f} (${((Date.now() - t) / 1000).toFixed(0)} s)\n${out.trim()}`); if (code) { console.log(`${f} FAILED`); process.exitCode = 1; } done(); }); });
await Promise.all(['parity.mjs', 'replay.mjs', 'server.mjs'].map(go));
await go('ui.mjs'); await go('speed.mjs');
