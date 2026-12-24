// Sends requests to the engine: Python through the local server, or the browser copy in a background worker.
// Each kind of request has its own lane. A newer request replaces the one still running in that lane.
import { run } from '../shared/engine.js';
import type { Request } from '../shared/types.js';

export class Replaced extends Error {}
const python = document.documentElement.dataset.engine === 'python';
const running = new Map<string, () => void>(), workers = new Map<string, Worker>(); let useWorkers = typeof Worker !== 'undefined';

export function ask<T>(q: Request): Promise<T> {
  const lane = q.only ?? 'main'; running.get(lane)?.();
  return new Promise<T>((done, fail) => {
    let cancel = () => {}; const stop = () => { fail(new Replaced()); cancel(); }; running.set(lane, stop);
    const answer = (a: { ok: boolean; result?: T; error?: string }) => { if (running.get(lane) === stop) running.delete(lane); a.ok ? done(a.result as T) : fail(Error(a.error)); };
    if (python) {
      const c = new AbortController(); cancel = () => c.abort();
      fetch('/api/run', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(q), signal: c.signal })
        .then(async r => answer(r.ok ? await r.json() : { ok: false, error: await r.text() })).catch(e => answer({ ok: false, error: e.message }));
      return;
    }
    const here = () => { try { answer({ ok: true, result: run(q) as T }); } catch (e) { answer({ ok: false, error: (e as Error).message }); } };
    if (!useWorkers) return here();
    try {
      const w = workers.get(lane) ?? new Worker(new URL('./worker.js', import.meta.url), { type: 'module' }); workers.set(lane, w);
      cancel = () => { w.terminate(); workers.delete(lane); };
      w.onmessage = e => answer(e.data);
      w.onerror = () => { useWorkers = false; cancel(); here(); }; // the worker file could not load, so calculate in the page
      w.postMessage(q);
    } catch { useWorkers = false; here(); }
  });
}
