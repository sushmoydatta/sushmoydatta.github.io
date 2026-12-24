// The browser copy of engine/planner.py, for the version that runs without a server.
// Change both together; `npm test` compares them on random cases.
import type { Fix, FixKind, LogRow, Main, Plan, Request, Review, Route, Settings, Site, SiteResult, WhatIf } from './types.js';

type Rule = [number, number, number]; // default, lowest, highest
export const SETTINGS: Record<string, Rule> = {
  cut: [4, 0, 72], margin: [1, 0, 24], pgs: [3, 0, 30], vehicles: [2, 0, 15], perVehicle: [2, 1, 10],
  speed: [25, 1, 120], setup: [.5, 0, 10], road: [1.3, 1, 3],
  litres: [2.5, 0, 50], fuel: [105, 0, 1000], perKm: [45, 0, 1000], crew: [800, 0, 1e5], limit: [5, .01, 1e4],
  basicPower: [50, 5, 95], basicLoss: [10, 0, 100],
  batteryPrice: [120000, 0, 1e8], genPrice: [600000, 0, 1e9], years: [3, 1, 20], tolerance: [15, 0, 500],
  depotLat: [23.99, -90, 90], depotLon: [90.4, -180, 180], extraBattery: [0, 0, 48],
};
export const SITE: Record<string, Rule> = { customers: [0, 0, 1e7], battery: [0, 0, 200], charge: [100, 0, 100], cover: [0, 0, 100], cuts: [0, 0, 2000], lat: [0, -90, 90], lon: [0, -180, 180] };
export const LOG: Record<string, Rule> = { cut: [0, 0, 1000], battery: [0, 0, 1000], pgHours: [0, 0, 1000], litres: [0, 0, 1e5], km: [0, 0, 1e5] };
const EPS = 1e-9;
const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);

export function num(v: unknown, [d, lo, hi]: Rule): number {
  const n = typeof v === 'string' && !v.trim() || v == null ? NaN : Number(v);
  return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d;
}
const pick = (r: any, rules: Record<string, Rule>) => Object.fromEntries(Object.entries(rules).map(([k, rule]) => [k, num(r?.[k], rule)]));

function clean(q: Request) {
  const st: Settings = pick(q.settings, SETTINGS);
  for (const k of ['pgs', 'vehicles', 'perVehicle']) st[k] = Math.trunc(st[k]);
  const sites = (q.sites ?? []).slice(0, 300).map(r => {
    const s = { ...pick(r, SITE), id: String(r.id ?? '').slice(0, 40), down: !!r.down, fixed: !!r.fixed, basicOk: !!r.basicOk, lock: r.lock === 'send' || r.lock === 'skip' ? r.lock : 'auto' } as Site;
    s.battery += st.extraBattery; return s;
  });
  const log = (q.log ?? []).slice(0, 2000).map(r => ({ ...pick(r, LOG), date: r.date, site: r.site }) as LogRow);
  return { st, sites, log };
}

type Point = [number, number];
function km(st: Settings, a: Point, b: Point): number {
  const p = Math.PI / 180;
  const h = Math.sin((b[0] - a[0]) * p / 2) ** 2 + Math.cos(a[0] * p) * Math.cos(b[0] * p) * Math.sin((b[1] - a[1]) * p / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h)) * st.road;
}

function siteResult(st: Settings, s: Site, hours: number, arrival: number | null, reduce: boolean): SiteResult {
  const until = arrival === null ? hours : Math.min(hours, arrival), have = s.battery * s.charge / 100;
  const cover = s.cover / 100, power = st.basicPower / 100, loss = st.basicLoss / 100;
  let full = Math.min(until, have), basic = 0, dark = Math.max(0, until - have);
  if (dark > 0 && reduce && s.basicOk && (1 - cover) * (1 - power) > loss) {
    basic = Math.min(dark / (1 - power), have / power);
    full = have - basic * power;
    dark = Math.max(0, until - full - basic);
  }
  return { full: full + hours - until, basic, dark, switchAt: s.battery ? 100 * basic * power / s.battery : 0, lost: s.customers * (loss * basic + (1 - cover) * dark) };
}

class Dispatch {
  hours: number; need: number[]; alone = new Map<number, number>(); pts = new Map<number, Point>(); memo = new Map<number, number>();
  constructor(private st: Settings, private sites: Site[], private reduce = true) {
    this.hours = st.cut + st.margin;
    this.need = sites.map((_, i) => i).filter(i => sites[i].down && !sites[i].fixed);
    this.pts.set(-1, [st.depotLat, st.depotLon]);
    for (const i of this.need) { this.alone.set(i, siteResult(st, sites[i], this.hours, null, reduce).lost); this.pts.set(i, [sites[i].lat, sites[i].lon]); }
  }
  dist(a: number, b: number): number {
    const k = (a + 1) * 1000 + b + 1; let d = this.memo.get(k);
    if (d === undefined) this.memo.set(k, d = km(this.st, this.pts.get(a)!, this.pts.get(b)!));
    return d;
  }
  route(stops: number[]) {
    if (!stops.length) return { score: 0, road: 0, taka: 0, at: [] as number[] };
    const st = this.st, at: number[] = []; let t = 0, road = 0, from = -1, fuel = 0, score = 0;
    for (const i of stops) {
      const d = this.dist(from, i); road += d; t += d / st.speed + st.setup; at.push(t);
      fuel += Math.max(0, this.hours - t) * st.litres;
      score += siteResult(st, this.sites[i], this.hours, t, this.reduce).lost - this.alone.get(i)!; from = i;
    }
    road += this.dist(from, -1);
    const taka = road * st.perKm + st.crew + fuel * st.fuel;
    return { score: score + taka / st.limit, road, taka, at };
  }
  bestInsert(routes: number[][], i: number, byRoad = false) {
    let best: { gain: number; v: number; k: number } | null = null;
    routes.forEach((r, v) => {
      if (r.length >= this.st.perVehicle) return;
      const old = this.route(r);
      for (let k = 0; k <= r.length; k++) {
        const now = this.route([...r.slice(0, k), i, ...r.slice(k)]), gain = byRoad ? now.road - old.road : now.score - old.score;
        if (!best || gain < best.gain - EPS) best = { gain, v, k };
      }
    });
    return best as { gain: number; v: number; k: number } | null;
  }
  fill(routes: number[][], pool: number[], must: Set<number>) {
    while (sum(routes.map(r => r.length)) < this.st.pgs) {
      const left = pool.filter(i => !routes.some(r => r.includes(i))), forced = left.filter(i => must.has(i));
      let best: { gain: number; v: number; k: number; i: number } | null = null;
      for (const i of forced.length ? forced : left) { const b = this.bestInsert(routes, i); if (b && (!best || b.gain < best.gain - EPS)) best = { ...b, i }; }
      if (!best || (!forced.length && best.gain > -EPS)) break;
      routes[best.v].splice(best.k, 0, best.i);
    }
    return routes;
  }
  score(routes: number[][]) { return sum(routes.map(r => this.route(r).score)); }
  optimise(): Plan {
    const pool = this.need.filter(i => this.sites[i].lock !== 'skip'), must = new Set(pool.filter(i => this.sites[i].lock === 'send'));
    let routes = this.fill(Array.from({ length: this.st.vehicles }, () => [] as number[]), pool, must), best = this.score(routes);
    for (let n = 0; n < 20; n++) {
      const stops = routes.flat(); let found: number[][] | null = null;
      const outs = [...stops.map(a => [a]), ...stops.flatMap((a, x) => stops.slice(x + 1).map(b => [a, b]))];
      for (const out of outs) {
        const base = () => routes.map(r => r.filter(i => !out.includes(i)));
        const tries = [this.fill(base(), pool, must)];
        if (out.length === 1 && !must.has(out[0])) tries.push(this.fill(base(), pool.filter(i => i !== out[0]), must));
        for (const t of tries) {
          const kept = t.flat(); if (stops.some(i => must.has(i) && !kept.includes(i))) continue;
          const v = this.score(t); if (v < best - 1e-7) { best = v; found = t; }
        }
      }
      if (!found) break; routes = found;
    }
    return this.report(routes);
  }
  busiest(): Plan {
    const routes = Array.from({ length: this.st.vehicles }, () => [] as number[]), room = Math.min(this.st.pgs, this.st.vehicles * this.st.perVehicle);
    for (const i of [...this.need].sort((a, b) => this.sites[b].customers - this.sites[a].customers).slice(0, room)) { const b = this.bestInsert(routes, i, true)!; routes[b.v].splice(b.k, 0, i); }
    return this.report(routes);
  }
  report(routes: number[][]): Plan {
    const at = new Map<number, number>(), out: Route[] = []; let road = 0, taka = 0;
    routes.forEach((r, v) => { const q = this.route(r); road += q.road; taka += q.taka; r.forEach((i, k) => at.set(i, q.at[k]));
      if (r.length) out.push({ vehicle: v + 1, km: q.road, taka: q.taka, stops: r.map((site, k) => ({ site, at: q.at[k] })) }); });
    const sites = this.need.map(i => ({ ...siteResult(this.st, this.sites[i], this.hours, at.get(i) ?? null, this.reduce), site: i, at: at.get(i) ?? null, lostAlone: this.alone.get(i)!,
      darkNothing: siteResult(this.st, this.sites[i], this.hours, null, false).dark }));
    const nothing = sum(this.need.map(i => siteResult(this.st, this.sites[i], this.hours, null, false).lost)), lost = sum(sites.map(s => s.lost));
    return { lost, saved: nothing - lost, taka, km: road, litres: sum([...at.values()].map(a => Math.max(0, this.hours - a) * this.st.litres)), pgs: at.size, routes: out, sites,
      wasted: [...at.keys()].filter(i => this.sites[i].battery * this.sites[i].charge / 100 >= this.hours).length };
  }
}

function fixes(st: Settings, sites: Site[]): Fix[] {
  const out: Fix[] = [], hours = st.cut + st.margin;
  sites.forEach((s, i) => {
    const gap = Math.max(0, hours - s.battery); if (s.fixed || gap <= EPS || s.cuts <= 0) return;
    const road = km(st, [st.depotLat, st.depotLon], [s.lat, s.lon]), run = Math.max(0, hours - road / st.speed - st.setup);
    const pg = (2 * road * st.perKm + st.crew + run * st.litres * st.fuel) * s.cuts, genRun = gap * st.litres * st.fuel * s.cuts;
    const cost: Record<FixKind, number> = { pg: pg * st.years, battery: gap * st.batteryPrice, generator: st.genPrice + genRun * st.years };
    const best = (['pg', 'battery', 'generator'] as FixKind[]).reduce((a, b) => cost[b] < cost[a] ? b : a);
    const [price, year] = best === 'pg' ? [0, 0] : best === 'battery' ? [cost.battery, pg] : [st.genPrice, pg - genRun];
    out.push({ site: i, gap, pgYear: pg, cost, best, price, saving: cost.pg - cost[best], payback: year > EPS ? price / year : null });
  });
  return out.sort((a, b) => b.saving - a.saving);
}

function review(st: Settings, log: LogRow[]): Review {
  const rows = log.map(r => { const expected = r.pgHours * st.litres;
    return { cost: r.km * st.perKm + st.crew + r.litres * st.fuel, expected, avoidable: r.battery >= r.cut, check: r.litres > expected * (1 + st.tolerance / 100) + EPS, extra: Math.max(0, r.litres - expected) }; });
  const a = rows.filter(r => r.avoidable), c = rows.filter(r => r.check);
  return { rows, trips: rows.length, taka: sum(rows.map(r => r.cost)), avoidable: a.length, avoidableTaka: sum(a.map(r => r.cost)), check: c.length, checkTaka: sum(c.filter(r => !r.avoidable).map(r => r.extra * st.fuel)) };
}

export function run(q: Request): Main | WhatIf {
  const { st, sites, log } = clean(q);
  if (q.only === 'whatif') return { plan: new Dispatch(st, sites).optimise(),
    curve: Array.from({ length: 9 }, (_, n) => { const p = new Dispatch({ ...st, pgs: n }, sites).optimise(); return { pgs: n, used: p.pgs, lost: p.lost, taka: p.taka }; }) };
  const free = sites.map(s => ({ ...s, lock: 'auto' as const }));
  const plans: Main['plans'] = { nothing: new Dispatch({ ...st, pgs: 0 }, free, false).report([]), busiest: new Dispatch(st, free, false).busiest(), tool: new Dispatch(st, free).optimise() };
  if (sites.some(s => s.lock !== 'auto')) plans.yours = new Dispatch(st, sites).optimise();
  return { hours: st.cut + st.margin, plans, fixes: fixes(st, sites), review: review(st, log) };
}
