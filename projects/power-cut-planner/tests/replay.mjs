// At the end of the cut, the Replay counters must equal the totals that the engine gives for the same plan.
import { clean, run } from '../dist/shared/engine.js';
import { batteryLeft, lostBy, stateAt, takaBy } from '../dist/shared/replay.js';
import { makeSites } from './cases.mjs';
let checked = 0; const near = (a, b, what) => { checked++; if (Math.abs(a - b) > 1e-6 * Math.max(1, Math.abs(b))) throw Error(`${what}: ${a}, expected ${b}`); };
for (let n = 1; n <= 40; n++) {
  const q = { settings: { cut: [2, 4, 9][n % 3], pgs: n % 5, extraBattery: n % 2, extraCover: n % 4 * 20 }, sites: makeSites(15, n * 97), log: [] };
  const m = run(q), { st, sites } = clean(q), c = { hours: m.hours, st, sites };
  for (const p of Object.values(m.plans)) {
    near(lostBy(c, p, c.hours), p.lost, 'customer-hours lost'); near(takaBy(c, p, c.hours), p.taka, 'taka spent'); near(lostBy(c, p, 0), 0, 'lost at the start');
    for (const s of p.sites) { const left = batteryLeft(c, s, c.hours); if (left < 0 || left > 1 || stateAt(c, s, c.hours - 1e-3) === 0 && left > 1e-6) throw Error('a dark site still has battery'); }
  }
}
console.log(`Replay counters match the engine totals in all ${checked} checks.`);
