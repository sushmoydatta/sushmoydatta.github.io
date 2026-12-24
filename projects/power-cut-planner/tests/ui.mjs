// Drives the browser version in headless Edge or Chrome. Set BROWSER to use another Chromium browser.
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { makeSites } from './cases.mjs';
const exe = [process.env.BROWSER, 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome', '/usr/bin/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(p => p && existsSync(p));
if (!exe || typeof WebSocket === 'undefined') { console.log('SKIPPED: the browser test needs Edge or Chrome, and Node.js 22 or newer.'); process.exit(0); }
const port = 48761, debug = 48762, wait = ms => new Promise(r => setTimeout(r, ms)), profile = mkdtempSync(join(tmpdir(), 'planner-ui-'));
const web = createServer(async (q, s) => { const p = q.url.split('?')[0]; try { const b = await readFile(p === '/' ? 'public/index.html' : 'dist' + p); s.writeHead(200, { 'content-type': p === '/' ? 'text/html' : 'text/javascript' }).end(b); } catch { s.writeHead(404).end(); } }).listen(port, '127.0.0.1');
const browser = spawn(exe, ['--headless=new', '--disable-gpu', '--no-first-run', '--window-size=1280,1000', `--remote-debugging-port=${debug}`, `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' });
let target; for (let i = 0; i < 60 && !target; i++) { await wait(250); try { target = (await (await fetch(`http://127.0.0.1:${debug}/json`)).json()).find(x => x.type === 'page'); } catch { /* still starting */ } }
const socket = new WebSocket(target.webSocketDebuggerUrl); await new Promise(r => socket.onopen = r);
let id = 0; const open = new Map(), thrown = [];
socket.onmessage = m => { const d = JSON.parse(m.data); if (d.id) { open.get(d.id)?.(d); open.delete(d.id); } else if (d.method === 'Runtime.exceptionThrown') thrown.push(d.params.exceptionDetails.exception?.description ?? d.params.exceptionDetails.text); };
const cdp = (method, params = {}) => new Promise(r => { open.set(++id, r); socket.send(JSON.stringify({ id, method, params })); });
const HELP = `const T = i => document.getElementById(i).textContent, N = i => +T(i).replace(/,/g, ''), Z = ms => new Promise(r => setTimeout(r, ms));
const until = async f => { for (let i = 0; i < 200; i++) { if (f()) return true; await Z(50); } throw Error('gave up waiting for ' + f); };
const S = (id, v, e = 'change') => { const x = document.getElementById(id); x.value = v; x.dispatchEvent(new Event(e, { bubbles: true })); }, end = () => S('clock', document.getElementById('clock').max, 'input');
const plannerTotal = () => document.querySelector('#q-bars .me')?.textContent ?? '', error = () => document.getElementById('error').hidden ? '' : T('error');
/** Longest time the page was frozen while f ran and for the given time after. */
const frozen = async (f, ms) => { let worst = 0, last = performance.now(), on = true; (async () => { while (on) { await Z(0); const n = performance.now(); worst = Math.max(worst, n - last); last = n; } })(); await Z(50); worst = 0; f(); await Z(ms); on = false; return Math.round(worst); };`;
const page = async code => { const r = (await cdp('Runtime.evaluate', { expression: `(async () => { ${HELP} ${code} })()`, awaitPromise: true, returnByValue: true })).result; if (r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description); return r.result.value; };
const go = async (state, query = '') => { await cdp('Page.navigate', { url: `http://127.0.0.1:${port}/${query}` }); await wait(600);
  await page(`localStorage.clear(); ${state ? `localStorage.setItem('power-cut-planner-1', ${JSON.stringify(JSON.stringify(state))});` : ''}`); await cdp('Page.reload'); await wait(500); await page(`await until(plannerTotal)`); };
const check = (ok, text, seen) => { console.log((ok ? 'ok   ' : 'FAIL ') + text + (ok ? '' : ': ' + JSON.stringify(seen))); if (!ok) process.exitCode = 1; };
const state = sites => ({ settings: {}, log: [], what: {}, edited: true, sites });
try {
  await cdp('Runtime.enable'); await cdp('Page.enable');
  await go();
  let r = await page(`await until(() => N('c-lost') >= 0); end(); return [T('verdict'), error(), document.querySelectorAll('#y-map [data-pick]').length]`);
  check(/planner/.test(r[0]) && !r[1] && r[2] > 0, 'the demo opens, plays to the end and gives a verdict', r);
  r = await page(`const before = plannerTotal(); location.hash = '#inputs'; await Z(300); document.querySelector('[data-del-s="0"]').click(); await until(() => T('i-head') === '21 sites'); await Z(1500);
    const e = error(); location.hash = '#replay'; await Z(700); end(); return [before, plannerTotal(), e, error(), T('verdict')]`);
  const kept = r[1]; check(!r[2] && !r[3], 'removing a site after opening Replay shows no error', r);
  r = await page(`return 0`); await cdp('Page.reload'); await wait(500); r = await page(`await until(plannerTotal); return plannerTotal()`);
  check(r === kept, 'the 14-day test follows the new site list', [kept, r]);
  await go();
  r = await page(`location.hash = '#what-if'; await Z(300); S('wextraCover', '40', 'input'); S('wextraBattery', '1', 'input'); await Z(700); document.getElementById('w-use').click(); await Z(1500);
    location.hash = '#today'; await Z(300); const today = N('t-big'); location.hash = '#replay'; await Z(500); end(); return [today, N('c-lost'), N('y-lost'), T('verdict')]`);
  check(Math.abs(r[0] - r[1]) <= 1, 'Replay counters include extra battery and neighbour cover', r);
  const gap = +(/([\d,]+) fewer/.exec(r[3])?.[1] ?? '0').replace(/,/g, ''); check(Math.abs(Math.abs(r[1] - r[2]) - gap) <= 1, 'the verdict agrees with the counters', r);
  await go(state(makeSites(50)));
  r = await page(`const a = await frozen(() => S('pcut', '5'), 4000); location.hash = '#what-if'; await Z(300); const b = await frozen(() => { for (const v of ['5', '6', '7', '8']) S('wcut', v, 'input'); }, 3000); return [a, b, error()]`);
  check(r[0] < 300 && r[1] < 300, `the page stays responsive with 50 sites (longest freeze ${r[0]} ms on an edit, ${r[1]} ms on a slider)`, r);
  await go(state([])); r = await page(`end(); return [T('verdict'), error()]`); check(!r[1], 'an empty site list shows no error', r);
  check(!thrown.length, 'nothing threw an error in the page', thrown);
} catch (e) { console.log('FAIL ' + e.message, thrown, await page(`return [error(), T('mark'), T('q-sub'), T('verdict')]`).catch(x => x.message)); process.exitCode = 1; }
finally { await Promise.race([cdp('Browser.close'), wait(2000)]); browser.kill(); web.close(); socket.close(); await wait(500); try { rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { /* the browser may still hold a file */ } }
