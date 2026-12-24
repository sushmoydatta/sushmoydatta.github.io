export const SETTINGS = {
    cut: [4, 0, 72], margin: [1, 0, 24], pgs: [3, 0, 30], vehicles: [2, 0, 15], perVehicle: [2, 1, 10],
    speed: [25, 1, 120], setup: [.5, 0, 10], road: [1.3, 1, 3],
    litres: [2.5, 0, 50], fuel: [105, 0, 1000], perKm: [45, 0, 1000], crew: [800, 0, 1e5], limit: [5, .01, 1e4],
    basicPower: [50, 5, 95], basicLoss: [10, 0, 100],
    batteryPrice: [120000, 0, 1e8], genPrice: [600000, 0, 1e9], years: [3, 1, 20], tolerance: [15, 0, 500],
    depotLat: [23.99, -90, 90], depotLon: [90.4, -180, 180], extraBattery: [0, 0, 48], extraCover: [0, 0, 100],
};
export const SITE = { customers: [0, 0, 1e7], battery: [0, 0, 200], charge: [100, 0, 100], cover: [0, 0, 100], cuts: [0, 0, 2000], lat: [0, -90, 90], lon: [0, -180, 180] };
export const LOG = { cut: [0, 0, 1000], battery: [0, 0, 1000], pgHours: [0, 0, 1000], litres: [0, 0, 1e5], km: [0, 0, 1e5] };
const EPS = 1e-9;
const sum = (a) => a.reduce((x, y) => x + y, 0);
export function num(v, [d, lo, hi]) {
    const n = typeof v === 'string' && !v.trim() || v == null ? NaN : Number(v);
    return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d;
}
const pick = (r, rules) => Object.fromEntries(Object.entries(rules).map(([k, rule]) => [k, num(r?.[k], rule)]));
/** Exactly what the engine works with: values in range, and the extra battery and cover added to each site. */
export function clean(q) {
    const st = pick(q.settings, SETTINGS);
    for (const k of ['pgs', 'vehicles', 'perVehicle'])
        st[k] = Math.trunc(st[k]);
    const sites = (q.sites ?? []).slice(0, 300).map(r => {
        const s = { ...pick(r, SITE), id: String(r.id ?? '').slice(0, 40), down: !!r.down, fixed: !!r.fixed, basicOk: !!r.basicOk, lock: r.lock === 'send' || r.lock === 'skip' ? r.lock : 'auto' };
        s.battery += st.extraBattery;
        s.cover = Math.min(100, s.cover + st.extraCover);
        return s;
    });
    const log = (q.log ?? []).slice(0, 2000).map(r => ({ ...pick(r, LOG), date: r.date, site: r.site }));
    return { st, sites, log };
}
function km(st, a, b) {
    const p = Math.PI / 180;
    const h = Math.sin((b[0] - a[0]) * p / 2) ** 2 + Math.cos(a[0] * p) * Math.cos(b[0] * p) * Math.sin((b[1] - a[1]) * p / 2) ** 2;
    return 2 * 6371 * Math.asin(Math.sqrt(h)) * st.road;
}
function siteResult(st, s, hours, arrival, reduce) {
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
/** Road km between every pair of sites. The depot is the last row and column. */
function distances(st, sites) {
    const pts = [...sites.map((s) => [s.lat, s.lon]), [st.depotLat, st.depotLon]], out = pts.map(() => pts.map(() => 0));
    for (let a = 0; a < pts.length; a++)
        for (let b = 0; b < a; b++)
            out[a][b] = out[b][a] = km(st, pts[a], pts[b]);
    return out;
}
const WORK = 400000; // most route checks in one search; a count, not a time limit, so both engines stop at the same point
class Dispatch {
    st;
    sites;
    reduce;
    dist;
    hours;
    need;
    pool;
    must;
    alone = new Map();
    facts = [];
    lists = new Map();
    settled = new Map();
    work = 0;
    pgs;
    constructor(st, sites, reduce = true, dist = distances(st, sites)) {
        this.st = st;
        this.sites = sites;
        this.reduce = reduce;
        this.dist = dist;
        this.hours = st.cut + st.margin;
        this.pgs = st.pgs;
        this.need = sites.map((_, i) => i).filter(i => sites[i].down && !sites[i].fixed);
        this.pool = this.need.filter(i => sites[i].lock !== 'skip');
        this.must = new Set(this.pool.filter(i => sites[i].lock === 'send'));
        const power = st.basicPower / 100, loss = st.basicLoss / 100;
        for (const i of this.need) {
            const s = sites[i], open = 1 - s.cover / 100, alone = siteResult(st, s, this.hours, null, reduce).lost;
            this.alone.set(i, alone);
            this.facts[i] = { have: s.battery * s.charge / 100, stretch: reduce && s.basicOk && open * (1 - power) > loss, perBasic: s.customers * loss, perDark: s.customers * open, alone };
        }
    }
    /** Score of one vehicle's route, relative to sending nobody. Same rules as siteResult, but only the total. */
    cost(stops) {
        if (!stops.length)
            return 0;
        const st = this.st, hours = this.hours, power = st.basicPower / 100, depot = this.sites.length;
        let t = 0, road = 0, run = 0, score = 0, at = depot;
        for (const i of stops) {
            const d = this.dist[at][i], f = this.facts[i];
            road += d;
            t += d / st.speed + st.setup;
            let until = hours;
            if (t < hours) {
                run += hours - t;
                until = t;
            }
            score -= f.alone;
            if (until > f.have) {
                let dark = until - f.have;
                if (f.stretch) {
                    const basic = Math.min(dark / (1 - power), f.have / power);
                    dark = Math.max(0, until - (f.have - basic * power) - basic);
                    score += f.perBasic * basic;
                }
                score += f.perDark * dark;
            }
            at = i;
        }
        road += this.dist[at][depot];
        return score + (road * st.perKm + st.crew + run * st.litres * st.fuel) / st.limit;
    }
    route(stops) {
        const st = this.st, depot = this.sites.length, at = [];
        if (!stops.length)
            return { road: 0, taka: 0, at };
        let t = 0, road = 0, from = depot, fuel = 0;
        for (const i of stops) {
            const d = this.dist[from][i];
            road += d;
            t += d / st.speed + st.setup;
            at.push(t);
            fuel += Math.max(0, this.hours - t) * st.litres;
            from = i;
        }
        road += this.dist[from][depot];
        return { road, taka: road * st.perKm + st.crew + fuel * st.fuel, at };
    }
    /** Every site that could join route r, best first, and the same by site. Worked out once per route. */
    options(r) {
        const key = r.join();
        let known = this.lists.get(key);
        if (known)
            return known;
        const old = this.cost(r), by = new Map();
        for (const i of this.pool) {
            if (r.includes(i))
                continue;
            let best = null;
            for (let k = 0; k <= r.length; k++) {
                const gain = this.cost([...r.slice(0, k), i, ...r.slice(k)]) - old;
                if (!best || gain < best.gain - EPS)
                    best = { gain, i, k };
            }
            by.set(i, best);
        }
        this.work += by.size * (r.length + 1);
        this.lists.set(key, known = { sorted: [...by.values()].sort((a, b) => a.gain - b.gain || a.i - b.i), by });
        return known;
    }
    fill(routes, skip = -1) {
        const used = new Set(routes.flat()), must = [...this.must], room = this.st.perVehicle;
        while (used.size < this.pgs) {
            const forced = must.some(i => !used.has(i));
            let best = null;
            this.work += routes.length;
            for (let v = 0; v < routes.length; v++) {
                if (routes[v].length >= room)
                    continue;
                for (const o of this.options(routes[v]).sorted) {
                    if (best && o.gain > best.gain + EPS)
                        break;
                    if (used.has(o.i) || o.i === skip || forced && !this.must.has(o.i))
                        continue;
                    if (!best || o.gain < best.gain - EPS || o.i < best.i)
                        best = { ...o, v }; // equal gains: the first site in the list
                }
            }
            if (!best || (!forced && best.gain > -EPS))
                break;
            routes[best.v].splice(best.k, 0, best.i);
            used.add(best.i);
        }
        return routes;
    }
    score(routes) { return sum(routes.map(r => this.cost(r))); }
    optimise(pgs = this.st.pgs) {
        this.pgs = pgs;
        this.settled.clear();
        this.work = 0;
        let [routes, best] = this.polish(Array.from({ length: this.st.vehicles }, () => []));
        for (let n = 0; n < 6; n++) {
            const stops = routes.flat();
            let found = null;
            for (const i of this.pool.filter(i => !stops.includes(i)).slice(0, 40)) {
                const bases = stops.length < pgs ? [routes] : stops.filter(j => !this.must.has(j)).map(j => routes.map(r => r.filter(k => k !== j)));
                for (const base of bases) {
                    let b = null;
                    for (let v = 0; v < base.length; v++) {
                        if (base[v].length >= this.st.perVehicle)
                            continue;
                        const o = this.options(base[v]).by.get(i);
                        if (!b || o.gain < b.gain - EPS)
                            b = { ...o, v };
                    }
                    if (!b || this.work > WORK)
                        continue;
                    const t = base.map(r => [...r]);
                    t[b.v].splice(b.k, 0, i);
                    const [q, v] = this.polish(t);
                    if (v < best - 1e-7) {
                        best = v;
                        found = q;
                    }
                }
            }
            if (!found)
                break;
            routes = found;
        }
        return this.report(routes);
    }
    polish(start) {
        let routes = this.fill(start.map(r => [...r])), best = this.score(routes);
        const seen = [];
        for (let n = 0; n < 20; n++) {
            const key = routes.map(r => r.join()).sort().join('|'), known = this.settled.get(key);
            if (known) {
                [routes, best] = known;
                break;
            } // this plan was improved before, so the end result is known
            seen.push(key);
            const stops = routes.flat();
            let found = null;
            const outs = [...stops.map(a => [a]), ...stops.flatMap((a, x) => stops.slice(x + 1).map(b => [a, b]))];
            for (const out of outs) {
                if (this.work > WORK)
                    break;
                const base = () => routes.map(r => r.filter(i => !out.includes(i))), tries = [this.fill(base())];
                if (out.length === 1 && !this.must.has(out[0]))
                    tries.push(this.fill(base(), out[0]));
                for (const t of tries) {
                    if (this.must.size) {
                        const kept = t.flat();
                        if (stops.some(i => this.must.has(i) && !kept.includes(i)))
                            continue;
                    }
                    const v = this.score(t);
                    if (v < best - 1e-7) {
                        best = v;
                        found = t;
                    }
                }
            }
            if (!found)
                break;
            routes = found;
        }
        for (const key of seen)
            this.settled.set(key, [routes, best]);
        return [routes, best];
    }
    habit(order) {
        const routes = Array.from({ length: this.st.vehicles }, () => []), room = Math.min(this.st.pgs, this.st.vehicles * this.st.perVehicle);
        for (const i of [...this.need].sort((a, b) => order(this.sites[a]) - order(this.sites[b])).slice(0, room)) {
            let best = null;
            for (let v = 0; v < routes.length; v++) {
                const r = routes[v];
                if (r.length >= this.st.perVehicle)
                    continue;
                for (let k = 0; k <= r.length; k++) {
                    const extra = this.route([...r.slice(0, k), i, ...r.slice(k)]).road - this.route(r).road;
                    if (!best || extra < best.extra - EPS)
                        best = { extra, v, k };
                }
            }
            routes[best.v].splice(best.k, 0, i);
        }
        return this.report(routes);
    }
    report(routes) {
        const at = new Map(), out = [];
        let road = 0, taka = 0;
        routes.forEach((r, v) => {
            const q = this.route(r);
            road += q.road;
            taka += q.taka;
            r.forEach((i, k) => at.set(i, q.at[k]));
            if (r.length)
                out.push({ vehicle: v + 1, km: q.road, taka: q.taka, stops: r.map((site, k) => ({ site, at: q.at[k] })) });
        });
        const sites = this.need.map(i => ({ ...siteResult(this.st, this.sites[i], this.hours, at.get(i) ?? null, this.reduce), site: i, at: at.get(i) ?? null, lostAlone: this.alone.get(i),
            darkNothing: siteResult(this.st, this.sites[i], this.hours, null, false).dark }));
        const nothing = sum(this.need.map(i => siteResult(this.st, this.sites[i], this.hours, null, false).lost)), lost = sum(sites.map(s => s.lost));
        return { lost, saved: nothing - lost, taka, km: road, litres: sum([...at.values()].map(a => Math.max(0, this.hours - a) * this.st.litres)), pgs: at.size, routes: out, sites,
            wasted: [...at.keys()].filter(i => this.sites[i].battery * this.sites[i].charge / 100 >= this.hours).length };
    }
}
function fixes(st, sites) {
    const out = [], hours = st.cut + st.margin;
    sites.forEach((s, i) => {
        const gap = Math.max(0, hours - s.battery);
        if (s.fixed || gap <= EPS || s.cuts <= 0)
            return;
        const road = km(st, [st.depotLat, st.depotLon], [s.lat, s.lon]), run = Math.max(0, hours - road / st.speed - st.setup);
        const pg = (2 * road * st.perKm + st.crew + run * st.litres * st.fuel) * s.cuts, genRun = gap * st.litres * st.fuel * s.cuts;
        const cost = { pg: pg * st.years, battery: gap * st.batteryPrice, generator: st.genPrice + genRun * st.years };
        const best = ['pg', 'battery', 'generator'].reduce((a, b) => cost[b] < cost[a] ? b : a);
        const [price, year] = best === 'pg' ? [0, 0] : best === 'battery' ? [cost.battery, pg] : [st.genPrice, pg - genRun];
        out.push({ site: i, gap, pgYear: pg, cost, best, price, saving: cost.pg - cost[best], payback: year > EPS ? price / year : null });
    });
    return out.sort((a, b) => b.saving - a.saving);
}
function review(st, log) {
    const rows = log.map(r => {
        const expected = r.pgHours * st.litres;
        return { cost: r.km * st.perKm + st.crew + r.litres * st.fuel, expected, avoidable: r.battery >= r.cut, check: r.litres > expected * (1 + st.tolerance / 100) + EPS, extra: Math.max(0, r.litres - expected) };
    });
    const a = rows.filter(r => r.avoidable), c = rows.filter(r => r.check);
    return { rows, trips: rows.length, taka: sum(rows.map(r => r.cost)), avoidable: a.length, avoidableTaka: sum(a.map(r => r.cost)), check: c.length, checkTaka: sum(c.filter(r => !r.avoidable).map(r => r.extra * st.fuel)) };
}
const busiest = (s) => -s.customers, shortest = (s) => s.battery * s.charge;
function carryOut(st, s, r, x) {
    const hours = st.cut + st.margin, power = st.basicPower / 100, loss = st.basicLoss / 100, planned = r.at === null ? hours : Math.min(hours, r.at);
    const full = r.basic > EPS ? r.full - (hours - planned) : s.battery * s.charge / 100, end = r.at === null ? x : Math.min(x, r.at);
    const on = Math.min(end, full), basic = Math.min(Math.max(0, end - full), r.basic), dark = Math.max(0, end - on - basic);
    return [s.customers * (loss * basic + (1 - s.cover / 100) * dark), on + basic * power];
}
const RULES = ['habit', 'busiest', 'shortest', 'planner'], CUTS = 28, RECHARGE = 8;
function fortnight(st, sites) {
    let seed = 20261;
    const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const cuts = Array.from({ length: CUTS }, () => { const x = st.cut * (.25 + .75 * (rnd() + rnd())); return { x, hit: sites.map(() => rnd() < .65) }; });
    const rules = {}, dist = distances(st, sites);
    for (const rule of RULES) {
        let charge = sites.map(s => s.charge), last = 12, taka = 0, pgs = 0;
        const lost = [];
        for (const { x, hit } of cuts) {
            const rest = Math.max(0, 12 - last);
            charge = charge.map(c => Math.min(100, c + 100 * rest / RECHARGE));
            const now = sites.map((s, i) => ({ ...s, charge: charge[i], down: hit[i], lock: 'auto' })), d = new Dispatch(st, now, rule !== 'habit', dist);
            const p = rule === 'planner' ? d.optimise() : d.habit(rule === 'shortest' ? shortest : busiest);
            let total = 0;
            for (const r of p.sites) {
                const [gone, used] = carryOut(st, now[r.site], r, x);
                total += gone;
                if (now[r.site].battery)
                    charge[r.site] = Math.max(0, charge[r.site] - 100 * used / now[r.site].battery);
            }
            for (const r of p.routes)
                taka += r.km * st.perKm + st.crew + sum(r.stops.map(q => Math.max(0, x - q.at))) * st.litres * st.fuel;
            pgs += p.pgs;
            lost.push(total);
            last = x;
        }
        rules[rule] = { lost, total: sum(lost), taka, pgs };
    }
    return { hours: cuts.map(c => c.x), rules };
}
export function run(q) {
    const { st, sites, log } = clean(q);
    if (q.only === 'whatif') {
        const d = new Dispatch(st, sites), plan = d.optimise();
        return { plan, curve: Array.from({ length: 9 }, (_, n) => { const p = n === st.pgs ? plan : d.optimise(n); return { pgs: n, used: p.pgs, lost: p.lost, taka: p.taka }; }) };
    }
    if (q.only === 'yours')
        return new Dispatch(st, sites).optimise();
    if (q.only === 'test')
        return fortnight(st, sites);
    const free = sites.map(s => ({ ...s, lock: 'auto' })), dist = distances(st, sites), simple = new Dispatch(st, free, false, dist);
    const plans = { nothing: simple.report([]), busiest: simple.habit(busiest), tool: new Dispatch(st, free, true, dist).optimise() };
    if (sites.some(s => s.lock !== 'auto'))
        plans.yours = new Dispatch(st, sites, true, dist).optimise();
    return { hours: st.cut + st.margin, plans, fixes: fixes(st, sites), review: review(st, log) };
}
