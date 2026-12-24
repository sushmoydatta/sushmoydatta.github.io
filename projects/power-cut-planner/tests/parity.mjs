// The Python and browser engines must give the same answers.
import { spawnSync } from 'node:child_process';
import { run } from '../dist/shared/engine.js';
const python = [process.env.PYTHON, 'python3', 'python', 'py'].find(n => n && spawnSync(n, ['-c', 'print(1)'], { encoding: 'utf8' }).stdout?.trim() === '1');
let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, R = (a, b) => a + (b - a) * rnd(), any = a => a[Math.floor(rnd() * a.length)];
const cases = Array.from({ length: 200 }, (_, n) => ({
  settings: { cut: any([1, 3, 4, 7]), margin: any([0, 1]), pgs: any([0, 2, 3, 6]), vehicles: any([0, 1, 2, 4]), perVehicle: any([1, 2, 3]), limit: any([1, 5, 40]), fuel: R(80, 160), extraBattery: any([0, 0, 1]), extraCover: any([0, 0, 25]) },
  sites: Array.from({ length: any([0, 5, 14, 22]) }, (_, i) => ({ id: 'S' + i, customers: Math.round(R(50, 1500)), battery: +R(0, 8).toFixed(2), charge: any([100, 70, 0]), cover: any([0, 20, 90]), cuts: any([0, 20, 60]), lat: 24 + R(-.2, .2), lon: 90.4 + R(-.2, .2), down: rnd() < .8, fixed: rnd() < .2, basicOk: rnd() < .7, lock: rnd() < .8 ? 'auto' : any(['send', 'skip']) })),
  log: Array.from({ length: 5 }, () => ({ date: '', site: 'x', cut: R(1, 6), battery: R(1, 6), pgHours: R(0, 5), litres: R(0, 20), km: R(5, 60) })), ...(n % 4 ? n % 10 === 1 ? { only: 'test' } : {} : { only: 'whatif' }) }));
const out = spawnSync(python, ['engine/planner.py', '--serve'], { input: cases.map(c => JSON.stringify(c)).join('\n'), encoding: 'utf8', maxBuffer: 1e9 }).stdout.trim().split('\n').map(l => JSON.parse(l));
function same(a, b, at) { if (typeof a === 'number' && typeof b === 'number') { if (Math.abs(a - b) > 1e-6 * Math.max(1, Math.abs(a))) throw Error(`${at}: ${a} and ${b}`); return; }
  if (a && b && typeof a === 'object') { const k = new Set([...Object.keys(a), ...Object.keys(b)]); for (const x of k) same(a[x], b[x], at + '.' + x); return; } if (a !== b) throw Error(`${at}: ${a} and ${b}`); }
cases.forEach((c, i) => { if (!out[i].ok) throw Error(out[i].error); same(out[i].result, JSON.parse(JSON.stringify(run(c))), 'case ' + i); });
console.log(`Python and browser engines agree on all ${cases.length} cases.`);
process.exitCode = spawnSync(python, ['tests/test_planner.py'], { stdio: 'inherit' }).status;
