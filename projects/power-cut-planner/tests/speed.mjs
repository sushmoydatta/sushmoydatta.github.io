// The browser engine must stay quick on large site lists. Limits are generous, so only a real slowdown fails.
import { run } from '../dist/shared/engine.js';
import { makeSites } from './cases.mjs';
const LIMITS = [[50, 3, 2, undefined, .3], [50, 3, 2, 'whatif', .8], [50, 3, 2, 'test', 2], [100, 6, 3, undefined, 1.5], [100, 6, 3, 'whatif', 4], [300, 10, 5, undefined, 6]];
let slow = 0; const only = process.argv[2] ? LIMITS.slice(0, +process.argv[2]) : LIMITS;
for (const [n, pgs, vehicles, kind, limit] of only) {
  const t = performance.now(); run({ settings: { pgs, vehicles }, sites: makeSites(n), log: [], only: kind });
  const s = (performance.now() - t) / 1000; if (s > limit) slow++;
  console.log(`${s > limit ? 'SLOW' : 'ok  '} ${n} sites, ${pgs} PGs, ${kind ?? 'main'}: ${s.toFixed(2)} s (limit ${limit} s)`);
}
process.exitCode = slow ? 1 : 0;
