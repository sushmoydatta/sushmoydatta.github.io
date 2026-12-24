import { LOG, SETTINGS, SITE, num, run } from '../shared/engine.js';
import { demoLog, demoSites } from '../shared/demo.js';
const $ = (id) => document.getElementById(id);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const python = document.documentElement.dataset.engine === 'python', KEY = 'power-cut-planner-1';
const n0 = (v) => Math.round(v).toLocaleString('en-US'), n1 = (v) => (+v.toFixed(1)).toLocaleString('en-US'), tk = (v) => n0(v) + ' taka';
const hm = (h) => { const m = Math.round(h * 60); return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h' + (m % 60 ? ` ${m % 60} min` : ''); };
const many = (n, one, more = one + 's') => `${n0(n)} ${n === 1 ? one : more}`;
const LABEL = {
    cut: 'Expected cut (hours)', margin: 'Safety margin (hours)', pgs: 'PGs available', vehicles: 'Vehicles', perVehicle: 'PGs per vehicle', speed: 'Average speed (km/h)', setup: 'Setup at site (hours)', road: 'Road factor',
    litres: 'PG fuel (litres/hour)', fuel: 'Fuel price (taka/litre)', perKm: 'Vehicle cost (taka/km)', crew: 'Crew cost (taka/vehicle trip)', limit: 'Most to pay per customer-hour saved (taka)',
    basicPower: 'Basic service power (%)', basicLoss: 'Basic service loss (%)', batteryPrice: 'Battery price per backup hour (taka)', genPrice: 'Fixed generator price (taka)', years: 'Years to compare', tolerance: 'Fuel tolerance (%)', depotLat: 'Depot latitude', depotLon: 'Depot longitude', extraBattery: 'Extra battery at every site (hours)', extraCover: 'Extra neighbour cover (%)',
};
const defaults = () => Object.fromEntries(Object.entries(SETTINGS).map(([k, r]) => [k, r[0]]));
const demo = () => ({ settings: defaults(), sites: structuredClone(demoSites), log: structuredClone(demoLog), what: {}, edited: false, picks: null, low: true });
let st = demo(), main, seq = 0, wseq = 0;
async function ask(q) {
    if (!python)
        return run(q);
    const r = await fetch('/api/run', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(q) });
    if (!r.ok)
        throw Error(await r.text());
    const a = await r.json();
    if (!a.ok)
        throw Error(a.error);
    return a.result;
}
const fail = (e) => { $('error').hidden = !e; $('error').textContent = e ? `The plan could not be calculated: ${e.message}` : ''; };
async function update(edited = true) {
    const id = ++seq;
    if (edited)
        st.edited = true;
    save();
    try {
        const m = await ask({ settings: st.settings, sites: st.sites, log: st.log });
        if (id !== seq)
            return;
        main = m;
        fail();
        draw();
        await whatIf();
        await replay();
    }
    catch (e) {
        fail(e);
    }
}
function save() { try {
    localStorage.setItem(KEY, JSON.stringify(st));
}
catch { /* storage may be off */ } window.claude?.hot?.snapshot?.(() => st); }
function load(d) {
    if (!d?.sites)
        try {
            d = JSON.parse(localStorage.getItem(KEY) ?? 'null');
        }
        catch {
            d = null;
        }
    return d?.sites && d?.log ? { ...demo(), ...d, settings: { ...defaults(), ...d.settings } } : demo();
}
/** Replace HTML but keep the cursor in the same field. */
function put(id, html) { const a = document.activeElement?.id; $(id).innerHTML = html; if (a && $(id).querySelector('#' + CSS.escape(a)))
    $(a).focus(); }
const field = (k, v, pre) => { const [, lo, hi] = SETTINGS[k]; return `<label for="${pre}${k}">${LABEL[k]}<input type="number" id="${pre}${k}" data-k="${k}" min="${lo}" max="${hi}" step="any" value="${v}"></label>`; };
const table = (heads, rows, num = []) => `<thead><tr>${heads.map((h, i) => `<th class="${num.includes(i) ? 'n' : ''}">${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map((c, i) => `<td data-l="${heads[i]}" class="${num.includes(i) ? 'n' : ''}"><span>${c}</span></td>`).join('')}</tr>`).join('')}</tbody>`;
const current = () => main.plans.yours ?? main.plans.tool;
const name = (i) => st.sites[i].id;
function advice(p, s) {
    const site = st.sites[s.site], have = site.battery * site.charge / 100;
    if (s.at !== null)
        return ['Send PG', `Dark for ${hm(s.darkNothing)} without help. PG ready after ${hm(s.at)}.` + (s.dark > .01 ? ` Still dark for ${hm(s.dark)} before it arrives.` : '') + (s.basic > .01 ? ` Basic service until then${s.switchAt >= site.charge - .5 ? '' : `, from ${n0(s.switchAt)}% battery`}.` : '')];
    if (s.darkNothing < .01)
        return ['Wait', `Battery lasts ${hm(have)}, and the plan covers ${hm(main.hours)}. No trip needed.`];
    if (s.basic > .01)
        return ['Lower service', (s.basic * st.settings.basicPower / 100 >= have - .01 ? 'Switch to basic service now' : `Switch to basic service at ${n0(s.switchAt)}% battery`) + (s.dark > .01 ? `. Still dark for ${hm(s.dark)}.` : '. It then stays on.')];
    return ['No help', `Dark for ${hm(s.dark)}. ` + (site.lock === 'skip' ? 'You held the PG back.' : p.pgs >= Math.min(st.settings.pgs, st.settings.vehicles * st.settings.perVehicle) ? 'No PG or vehicle space left.' : 'A trip would cost more than your limit, or arrive too late.')];
}
function drawToday() {
    const p = current(), P = main.plans, lower = p.sites.filter(s => s.at === null && s.basic > .01).length;
    put('f-today', ['cut', 'margin', 'pgs', 'vehicles', 'perVehicle', 'fuel'].map(k => field(k, st.settings[k], 't')).join(''));
    $('t-head').textContent = p.sites.length ? `Send ${p.pgs} of ${many(st.settings.pgs, 'PG')}, lower service at ${many(lower, 'site')}` : 'No site needs help now';
    $('t-big').textContent = n0(p.lost);
    $('t-sub').textContent = `customer-hours lost if the cut lasts ${hm(main.hours)}, the expected time plus your margin`;
    const list = [['No PGs, full service', P.nothing, false], ['PGs to the busiest sites', P.busiest, false], [P.yours ? 'Planner without your choices' : 'This plan', P.tool, !P.yours]];
    if (P.yours)
        list.push(['Planner with your choices', P.yours, true]);
    const mx = Math.max(1, ...list.map(l => l[1].lost));
    $('t-cmp').innerHTML = list.map(([t, q, me]) => `<section class="${me ? 'me' : ''}"><div><b>${t}</b><b>${n0(q.lost)} lost</b></div><i style="width:${q.lost / mx * 100}%"></i><span class="soft">${tk(q.taka)}${q.saved > .5 && q.taka ? `, ${(q.taka / q.saved).toFixed(2)} taka per customer-hour saved` : ''}${q.wasted ? `, ${many(q.wasted, 'trip')} not needed` : ''}</span></section>`).join('');
    $('t-note').textContent = `An hour on basic service counts as ${n0(st.settings.basicLoss)}% of an hour lost. Costs cover this cut only.`;
    $('t-routes').innerHTML = p.routes.length ? `<table class="stack">${table(['Vehicle', 'Stops in order', 'Distance', 'Cost'], p.routes.map(r => [`Vehicle ${r.vehicle}`, r.stops.map(s => `<b>${esc(name(s.site))}</b> ready after ${hm(s.at)}`).join('<br>'), `${n1(r.km)} km`, tk(r.taka)]), [2, 3])}</table><p class="soft" style="margin-top:10px">Total ${n1(p.km)} km, about ${n0(p.litres)} litres of PG fuel, ${tk(p.taka)}. Vehicles return to the depot.</p>` : '<p>No vehicle needs to go out.</p>';
    const rows = [...p.sites].sort((a, b) => Number(b.at !== null) - Number(a.at !== null) || b.darkNothing * st.sites[b.site].customers - a.darkNothing * st.sites[a.site].customers);
    put('t-sites', table(['Site', 'Customers', 'Do this', 'Why', 'Your call'], rows.map(s => {
        const [a, w] = advice(p, s), l = st.sites[s.site].lock;
        return [`<b>${esc(name(s.site))}</b>`, n0(st.sites[s.site].customers), `<span class="act ${a === 'Send PG' ? 'acc' : a === 'No help' ? 'red' : ''}">${a}</span>`, w, `<select id="k${s.site}" data-lock="${s.site}" aria-label="Your call for ${esc(name(s.site))}">${[['auto', 'Planner decides'], ['send', 'Send PG'], ['skip', 'No PG']].map(o => `<option value="${o[0]}" ${o[0] === l ? 'selected' : ''}>${o[1]}</option>`).join('')}</select>`];
    }), [1]));
    drawMap(p);
}
function drawMap(p) {
    const svg = $('map'), W = svg.clientWidth, H = 400;
    if (!W)
        return;
    const pts = [[st.settings.depotLat, st.settings.depotLon], ...st.sites.map(s => [s.lat, s.lon])], la = pts.map(q => q[0]), lo = pts.map(q => q[1]);
    const y0 = Math.min(...la), y1 = Math.max(...la), x0 = Math.min(...lo), x1 = Math.max(...lo), kx = Math.cos((y0 + y1) / 2 * Math.PI / 180), f = Math.min((W - 90) / Math.max(1e-6, (x1 - x0) * kx), (H - 60) / Math.max(1e-6, y1 - y0));
    const at = ([a, o]) => [W / 2 + (o - (x0 + x1) / 2) * kx * f, H / 2 - (a - (y0 + y1) / 2) * f], D = at(pts[0]), pos = (i) => at(pts[i + 1]), plan = new Map(p.sites.map(s => [s.site, s]));
    const lines = p.routes.map(r => `<polyline points="${[D, ...r.stops.map(s => pos(s.site)), D].map(q => q.map(v => v.toFixed(1)).join()).join(' ')}" fill="none" stroke="var(--acc)" stroke-width="2" ${r.vehicle % 2 ? '' : 'stroke-dasharray="7 5"'}/>`).join('');
    const dots = st.sites.map((s, i) => {
        const [x, y] = pos(i), q = plan.get(i), R = 5 + Math.sqrt(Math.max(0, s.customers)) / 5;
        const fill = !q ? 'var(--panel)' : q.at !== null ? 'var(--acc)' : q.dark > .01 || q.basic > .01 ? 'var(--mid)' : 'var(--ink)';
        return `<circle cx="${x}" cy="${y}" r="${Math.min(R, 16)}" fill="${fill}" stroke="var(--ink)" stroke-width="1.5"><title>${esc(s.id)}: ${q ? advice(p, q)[0] : s.fixed && s.down ? 'own generator' : 'grid on'}</title></circle>${q?.at != null ? `<text x="${x}" y="${y - 20 < 14 ? y + 32 : y - 20}" text-anchor="middle" fill="var(--ink)" stroke="var(--panel)" stroke-width="4" paint-order="stroke" font-size="14" font-weight="600">${esc(s.id)}</text>` : ''}`;
    }).join('');
    svg.innerHTML = lines + dots + `<rect x="${D[0] - 9}" y="${D[1] - 9}" width="18" height="18" fill="var(--ink)" stroke="var(--panel)" stroke-width="2"/><text x="${D[0]}" y="${D[1] + 27}" text-anchor="middle" fill="var(--ink)" stroke="var(--panel)" stroke-width="4" paint-order="stroke" font-size="14" font-weight="600">Depot</text>`;
    let k = $('mapkey');
    if (!k) {
        k = document.createElement('p');
        k.id = 'mapkey';
        k.className = 'soft';
        svg.after(k);
    }
    k.innerHTML = [['--acc', 'PG sent'], ['--mid', 'Basic or dark'], ['--ink', 'Battery is enough'], ['--panel', 'Grid or own generator']].map(q => `<span style="display:inline-block;margin-right:14px"><span style="display:inline-block;width:12px;height:12px;border-radius:50%;border:1px solid var(--ink);background:var(${q[0]});margin-right:5px"></span>${q[1]}</span>`).join('') + 'Lines show the order of stops, not roads.';
}
const WHAT = [['pgs', 0, 8, 1], ['vehicles', 0, 6, 1], ['cut', 1, 12, .5], ['fuel', 60, 200, 5], ['extraBattery', 0, 4, .5], ['extraCover', 0, 60, 5]];
const whatSettings = () => ({ ...st.settings, ...st.what });
function drawWhatFields() { put('f-what', WHAT.map(([k, a, b, s]) => { const v = whatSettings()[k]; return `<label for="w${k}">${LABEL[k]}: <span id="wo${k}">${v}</span><input type="range" id="w${k}" data-w="${k}" min="${a}" max="${Math.max(b, v)}" step="${s}" value="${v}"></label>`; }).join('')); }
async function whatIf() {
    const id = ++wseq, q = whatSettings(), w = await ask({ settings: q, sites: st.sites, log: [], only: 'whatif' });
    if (id !== wseq)
        return;
    const a = current(), b = w.plan, d = b.lost - a.lost, c = b.taka - a.taka, same = !Object.keys(st.what).some(k => st.what[k] !== st.settings[k]);
    $('w-head').textContent = same ? 'Move a slider to compare with today' : `${Math.abs(d) < .5 ? 'The same customer-hours lost' : `${n0(Math.abs(d))} ${d > 0 ? 'more' : 'fewer'} customer-hours lost`}, ${Math.abs(c) < .5 ? 'same cost' : `${tk(Math.abs(c))} ${c > 0 ? 'more' : 'less'}`}`;
    $('w-cmp').innerHTML = `<table>${table(['', 'Today', 'What if'], [['Customer-hours lost', n0(a.lost), n0(b.lost)], ['Cost of this cut (taka)', n0(a.taka), n0(b.taka)], ['PGs sent', n0(a.pgs), n0(b.pgs)], ['Distance (km)', n1(a.km), n1(b.km)], ['PG fuel (litres)', n0(a.litres), n0(b.litres)], ['Sites going dark', n0(a.sites.filter(s => s.dark > .01).length), n0(b.sites.filter(s => s.dark > .01).length)]], [1, 2])}</table>`;
    const svg = $('curve'), W = svg.clientWidth, H = 280, mx = Math.max(1, ...w.curve.map(v => v.lost)), step = W / w.curve.length, last = w.curve.findIndex((v, i) => i > 0 && v.used <= w.curve[i - 1].used), top = last > 0 ? last - 1 : 8;
    if (W)
        svg.innerHTML = w.curve.map((v, i) => { const h = v.lost / mx * (H - 60), x = i * step + 3; return `<rect x="${x}" y="${H - 30 - h}" width="${step - 6}" height="${h}" fill="${v.pgs === q.pgs ? 'var(--acc)' : 'var(--mid)'}"/><text x="${x + step / 2 - 3}" y="${H - 36 - h}" text-anchor="middle" font-size="13" fill="var(--ink)">${v.lost >= 1e4 ? n0(v.lost / 1000) + 'k' : n0(v.lost)}</text><text x="${x + step / 2 - 3}" y="${H - 10}" text-anchor="middle" font-size="14" fill="var(--ink)">${v.pgs}</text>`; }).join('');
    const cap = q.vehicles * q.perVehicle;
    $('w-chead').textContent = top === 0 ? 'More PGs would not help here' : top >= 8 ? 'Each extra PG up to 8 still helps' : `Beyond ${many(top, 'PG')}, extra PGs don't help`;
    $('w-note').textContent = `Customer-hours lost, by number of PGs available. ` + (top === cap && top < 8 ? `The limit here is vehicles: ${q.vehicles} × ${q.perVehicle} PGs each.` : top < 8 ? 'After that, no trip saves enough for its cost.' : '');
}
const FIX = { pg: 'Keep sending a PG', battery: 'Add battery', generator: 'Install a generator' };
const save3 = (f) => f.filter(x => x.best !== 'pg');
function drawFixes() {
    const f = main.fixes, g = save3(f), y = st.settings.years, tot = g.reduce((a, b) => a + b.saving, 0), buy = g.reduce((a, b) => a + b.price, 0);
    $('x-head').textContent = g.length ? `${many(g.length, 'site')} could be cheaper to fix than to keep sending PGs` : 'Sending PGs is the cheapest option for now';
    $('x-sub').textContent = g.length ? `Spending ${tk(buy)} would save ${tk(tot)} net over ${many(y, 'year')}, if each site got a PG in every cut and each cut lasted ${hm(main.hours)}.` : '';
    put('f-fix', ['batteryPrice', 'genPrice', 'years', 'cut', 'margin'].map(k => field(k, st.settings[k], 'x')).join(''));
    put('x-table', table(['Site', 'Battery short by', 'Cuts per summer', `PG trips, ${y} yr`, `Battery, ${y} yr`, `Generator, ${y} yr`, 'Cheapest', 'Pays back in'], f.map(x => [`<b>${esc(name(x.site))}</b>`, hm(x.gap), n0(st.sites[x.site].cuts), n0(x.cost.pg), n0(x.cost.battery), n0(x.cost.generator), `<b class="${x.best === 'pg' ? '' : 'acc'}">${FIX[x.best]}</b>`, x.payback === null ? 'No purchase' : `${n1(x.payback)} yr`]), [1, 2, 3, 4, 5, 7]));
}
const cell = (pre, i, k, v, text = false) => `<input type="${text ? 'text' : 'number'}" step="any" id="${pre}${i}-${k}" data-${pre}="${i}" data-k="${k}" value="${esc(v)}" aria-label="${k}, row ${i + 1}">`;
const LK = ['cut', 'battery', 'pgHours', 'litres', 'km'];
function drawReview() {
    const r = main.review;
    $('r-head').textContent = `${r.avoidable} of ${many(r.trips, 'trip')} could have been avoided`;
    $('r-sub').textContent = `They cost ${tk(r.avoidableTaka)} of the ${tk(r.taka)} spent, because the battery outlasted the cut. ${many(r.check, 'fuel figure')} ${r.check === 1 ? 'is' : 'are'} more than ${n0(st.settings.tolerance)}% above the expected use and ${r.check === 1 ? 'needs' : 'need'} checking. That can have a normal reason, such as an older PG.`;
    put('r-table', table(['Date', 'Site', 'Cut (h)', 'Battery (h)', 'PG ran (h)', 'Litres claimed', 'Distance (km)', 'Expected litres', 'Cost (taka)', 'Result', ''], st.log.map((l, i) => {
        const v = r.rows[i];
        return [cell('l', i, 'date', l.date, true), cell('l', i, 'site', l.site, true), ...LK.map(k => cell('l', i, k, l[k])), n1(v.expected), n0(v.cost), [v.avoidable ? '<b class="red">Avoidable</b>' : '', v.check ? '<b>Fuel needs checking</b>' : ''].filter(Boolean).join('<br>') || 'Fine', `<button data-del-l="${i}" aria-label="Remove trip ${i + 1}">Remove</button>`];
    }), [7, 8]));
}
function drawInputs() {
    put('f-all', Object.keys(LABEL).filter(k => k !== 'extraBattery' && k !== 'extraCover').map(k => field(k, st.settings[k], 'a')).join(''));
    $('i-head').textContent = many(st.sites.length, 'site');
    const K = ['customers', 'battery', 'charge', 'cover', 'cuts', 'lat', 'lon'], B = ['down', 'fixed', 'basicOk'];
    put('i-table', table(['Site', 'Customers', 'Battery (h)', 'Charge (%)', 'Neighbour cover (%)', 'Cuts per summer', 'Latitude', 'Longitude', 'Grid down', 'Own generator', 'Basic allowed', ''], st.sites.map((s, i) => [cell('s', i, 'id', s.id, true), ...K.map(k => cell('s', i, k, s[k])), ...B.map(k => `<input type="checkbox" id="s${i}-${k}" data-s="${i}" data-k="${k}" ${s[k] ? 'checked' : ''} aria-label="${k}, row ${i + 1}">`), `<button data-del-s="${i}" aria-label="Remove ${esc(s.id)}">Remove</button>`])));
}
function summary() {
    const p = current(), b = main.plans.busiest, r = main.review, g = save3(main.fixes), less = b.lost > 0 ? (1 - p.lost / b.lost) * 100 : 0, d = b.taka - p.taka;
    return [['This cut', p.sites.length ? `${many(p.sites.length, 'site')} on battery. Send ${many(p.pgs, 'PG')}${p.pgs ? ` (${p.routes.flatMap(x => x.stops.map(s => name(s.site))).join(', ')})` : ''}. Cost: ${tk(p.taka)}.` : 'No site needs help.'],
        ['Against sending PGs to the busiest sites', `${n0(Math.abs(less))}% ${less >= 0 ? 'fewer' : 'more'} customer-hours lost, and ${tk(Math.abs(d))} ${d >= 0 ? 'cheaper' : 'more expensive'}.`],
        ['Past trips', `${r.avoidable} of ${many(r.trips, 'trip')} were avoidable, worth ${tk(r.avoidableTaka)}. ${many(r.check, 'fuel figure')} to check.`],
        ['Before next summer', g.length ? g.slice(0, 5).map(f => `${name(f.site)}: ${FIX[f.best].toLowerCase()} for ${tk(f.price)}, pays back in ${n1(f.payback)} years`).join('\n') : 'No purchase is cheaper than sending PGs.']];
}
function drawSummary() { $('s-body').innerHTML = `<h2>Summary for the manager</h2>` + summary().map(([h, t]) => `<div><h3>${h}</h3>${t.split('\n').map(x => `<p style="margin-top:4px">${esc(x)}</p>`).join('')}</div>`).join('') + `<p class="soft">${st.edited ? 'Based on the values entered in this tool.' : 'Based on demo data, so these are not real savings.'} Check on site before acting.</p>`; }
const sides = {};
let plansNow = null, clock = 0, timer = 0, rseq = 0, played = false, known = '';
const room = () => Math.min(st.settings.pgs, st.settings.vehicles * st.settings.perVehicle);
const downSites = () => st.sites.map((s, i) => ({ s, i })).filter(q => q.s.down && !q.s.fixed).sort((a, b) => b.s.customers - a.s.customers);
const busy = () => downSites().slice(0, room()).map(q => q.s.id);
const picks = () => { const ok = downSites().map(q => q.s.id); return (st.picks ?? busy()).filter(p => ok.includes(p)).slice(0, room()); };
async function replay() {
    const id = ++rseq, mine = new Set(picks()), sites = st.sites.map(s => ({ ...s, lock: mine.has(s.id) ? 'send' : 'skip', basicOk: s.basicOk && st.low }));
    const key = JSON.stringify([st.settings, st.sites]), fresh = key !== known;
    const [a, b] = await Promise.all([ask({ settings: st.settings, sites, log: [] }), !fresh && plansNow ? plansNow.c : ask({ settings: st.settings, sites: st.sites.map(s => ({ ...s, lock: 'auto' })), log: [] }).then(m => m.plans.tool)]);
    if (id !== rseq)
        return;
    plansNow = { y: a.plans.yours ?? a.plans.nothing, c: b };
    known = key;
    put('f-rep', ['cut', 'pgs', 'vehicles'].map(k => field(k, st.settings[k], 'p')).join(''));
    drawPicks();
    stop();
    buildScenes();
    setClock(0);
    if (!played) {
        played = true;
        if (!matchMedia('(prefers-reduced-motion:reduce)').matches && (location.hash.slice(1) || 'replay') === 'replay')
            play();
    }
    // The 14-day test does not depend on your picks, so it runs again only when sites or settings change.
    if (!fresh)
        return;
    const t = await ask({ settings: st.settings, sites: st.sites, log: [], only: 'test' });
    if (key === known)
        drawTest(t);
}
function drawPicks() {
    const mine = picks();
    $('p-head').textContent = `Your picks: ${mine.length} of ${many(room(), 'PG')}`;
    $('p-low').checked = st.low;
    put('picks', downSites().map(({ s, i }) => `<button id="pk${i}" data-pick="${esc(s.id)}" aria-pressed="${mine.includes(s.id)}"><b>${esc(s.id)}</b><small>${n0(s.customers)} customers, ${n1(s.battery * s.charge / 100)} h battery</small></button>`).join('') || '<p>No site is without grid. Mark some in “Sites and costs”.</p>');
}
function pick(id) {
    const p = picks();
    if (p.includes(id))
        st.picks = p.filter(x => x !== id);
    else if (p.length >= room()) {
        stop();
        $('verdict').textContent = `All ${many(room(), 'PG')} are out. Take one back first.`;
        return;
    }
    else
        st.picks = [...p, id];
    save();
    replay().catch(fail);
}
/** What a site is doing at time t: 2 full, 1 basic, 0 dark, 3 on a PG. */
function stateAt(s, t) {
    if (s.at !== null && t >= s.at)
        return 3;
    const until = s.at === null ? main.hours : Math.min(main.hours, s.at), full = s.full - (main.hours - until);
    return t < full - 1e-6 ? 2 : t < full + s.basic - 1e-6 ? 1 : s.dark > 1e-6 && t >= until - s.dark - 1e-6 ? 0 : s.basic > 0 ? 1 : 2;
}
function lostBy(p, t) {
    const q = st.settings;
    return p.sites.reduce((a, s) => {
        const until = s.at === null ? main.hours : Math.min(main.hours, s.at), full = s.full - (main.hours - until), end = Math.min(t, until);
        const basic = Math.min(Math.max(0, end - full), s.basic), dark = Math.max(0, Math.min(s.dark, end - full - s.basic)), site = st.sites[s.site];
        return a + site.customers * (q.basicLoss / 100 * basic + (1 - site.cover / 100) * dark);
    }, 0);
}
function takaBy(p, t) {
    if (t <= 0)
        return 0;
    const f = st.settings.litres * st.settings.fuel, ran = (h) => p.sites.reduce((a, s) => a + (s.at === null ? 0 : Math.max(0, h - s.at)), 0) * f;
    return p.taka - ran(main.hours) + ran(Math.min(t, main.hours));
}
const layout = (W, H) => {
    const pts = [[st.settings.depotLat, st.settings.depotLon], ...st.sites.map(s => [s.lat, s.lon])], la = pts.map(q => q[0]), lo = pts.map(q => q[1]);
    const y0 = Math.min(...la), y1 = Math.max(...la), x0 = Math.min(...lo), x1 = Math.max(...lo), sx = (W - 76) / Math.max(1e-6, x1 - x0), sy = (H - 76) / Math.max(1e-6, y1 - y0);
    return pts.map(([a, o]) => [38 + (o - x0) * sx, H - 38 - (a - y0) * sy]);
};
function buildScenes() {
    if (!plansNow || !main)
        return;
    for (const k of ['y', 'c']) {
        const svg = $(k + '-map'), W = svg.clientWidth, H = svg.clientHeight, plan = plansNow[k];
        if (!W)
            continue;
        const focus = svg.contains(document.activeElement) ? document.activeElement.dataset.at : null;
        const P = layout(W, H), pos = (i) => P[i + 1], mine = new Map(plan.sites.map(s => [s.site, s])), size = (c) => 9 + Math.sqrt(c) * .62;
        svg.innerHTML = `<defs><radialGradient id="${k}g"><stop offset="0" stop-color="#ffd58a" stop-opacity=".85"/><stop offset=".35" stop-color="#ffb84d" stop-opacity=".32"/><stop offset="1" stop-color="#ffb84d" stop-opacity="0"/></radialGradient><radialGradient id="${k}p"><stop offset="0" stop-color="#22e6f2" stop-opacity=".8"/><stop offset=".4" stop-color="#22e6f2" stop-opacity=".25"/><stop offset="1" stop-color="#22e6f2" stop-opacity="0"/></radialGradient></defs>`
            + plan.routes.map(r => `<polyline points="${[P[0], ...r.stops.map(s => pos(s.site)), P[0]].map(q => q.join()).join(' ')}" fill="none" stroke="#22e6f2" stroke-opacity=".38" stroke-dasharray="3 5"/>`).join('')
            + st.sites.map((s, i) => {
                const [x, y] = pos(i), m = mine.get(i);
                if (!m)
                    return `<circle cx="${x}" cy="${y}" r="4" fill="#3b444b"/>`;
                const R = 9, len = 2 * Math.PI * R;
                return `<g data-n="${i}" ${k === 'y' ? `data-pick="${esc(s.id)}" data-at="${i}" role="button" tabindex="0" aria-pressed="${m.at !== null}"` : ''} aria-label="${esc(s.id)}, ${n0(s.customers)} customers, ${n1(s.battery * s.charge / 100)} hours battery"><title>${esc(s.id)}: ${n0(s.customers)} customers, ${n1(s.battery * s.charge / 100)} h battery</title><circle class="glow" cx="${x}" cy="${y}" r="${size(s.customers) * 1.9}"/><circle class="core" cx="${x}" cy="${y}" r="5"/><circle cx="${x}" cy="${y}" r="${R}" fill="none" stroke="#fff" stroke-opacity=".14" stroke-width="2.5"/><circle class="ring" cx="${x}" cy="${y}" r="${R}" fill="none" stroke-width="2.5" stroke-dasharray="${len}" transform="rotate(-90 ${x} ${y})"/><circle class="hit" cx="${x}" cy="${y}" r="20" fill="transparent"/></g>`;
            }).join('')
            + plan.sites.filter(s => s.at !== null).map(s => { const [x, y] = pos(s.site); return `<text x="${Math.min(W - 34, Math.max(34, x))}" y="${y < 40 ? y + 28 : y - 17}">${esc(st.sites[s.site].id)}</text>`; }).join('')
            + `<rect x="${P[0][0] - 7}" y="${P[0][1] - 7}" width="14" height="14" fill="#0a0d10" stroke="#f1efe9" stroke-width="1.5"/><text x="${P[0][0]}" y="${P[0][1] + 24}" style="font-weight:400">Depot</text>`
            + plan.routes.map(r => `<g class="car" data-v="${r.vehicle}"><circle r="8" fill="#22e6f2"/><rect x="-4.5" y="-3" width="9" height="6" rx="1" fill="#04181a"/></g>`).join('');
        const cars = [...svg.querySelectorAll('.car')];
        sides[k] = { plan, root: svg, key: k, cars: plan.routes.map((r, i) => ({ el: cars[i], r, pts: [P[0], ...r.stops.map(s => pos(s.site)), P[0]] })),
            sites: plan.sites.map(s => { const g = svg.querySelector(`[data-n="${s.site}"]`); return { s, glow: g.querySelector('.glow'), core: g.querySelector('.core'), ring: g.querySelector('.ring'), len: 2 * Math.PI * 9 }; }) };
        if (focus)
            svg.querySelector(`[data-at="${focus}"]`)?.focus();
        $(k + '-n').textContent = `${many(plan.pgs, 'PG')} sent`;
    }
    frame();
}
function eventsBy(p, t) {
    const e = [];
    for (const s of p.sites) {
        const id = name(s.site), until = s.at === null ? main.hours : Math.min(main.hours, s.at), full = s.full - (main.hours - until);
        if (s.at !== null && s.at <= main.hours)
            e.push([s.at, `PG running at ${id}`]);
        if (s.basic > .01)
            e.push([full, `${id} drops to basic service`]);
        if (s.dark > .01)
            e.push([until - s.dark, `${id} goes dark`]);
    }
    return e.filter(x => x[0] <= t + 1e-6).sort((a, b) => b[0] - a[0])[0];
}
function frame() {
    const t = clock, power = st.settings.basicPower / 100;
    for (const k of ['y', 'c']) {
        const S = sides[k];
        if (!S)
            continue;
        let dark = 0;
        for (const q of S.sites) {
            const v = stateAt(q.s, t), site = st.sites[q.s.site], have = site.battery * site.charge / 100;
            if (!v)
                dark++;
            const until = q.s.at === null ? main.hours : Math.min(main.hours, q.s.at), full = q.s.full - (main.hours - until), run = Math.min(t, until), used = Math.min(run, full) + Math.min(Math.max(0, run - full), q.s.basic) * power, left = site.battery ? Math.max(0, have - used) / site.battery : 0;
            q.glow.setAttribute('fill', `url(#${k}${v === 3 ? 'p' : 'g'})`);
            q.glow.setAttribute('opacity', ['0', '.38', '1', '1'][v]);
            q.core.setAttribute('fill', ['#0a0d10', '#8a6a35', '#ffe7ba', '#22e6f2'][v]);
            q.core.setAttribute('stroke', v ? 'none' : '#ff7a66');
            q.core.setAttribute('stroke-width', '1.5');
            q.ring.setAttribute('stroke', v === 3 ? '#22e6f2' : left < .25 ? '#ff7a66' : '#ffd58a');
            q.ring.setAttribute('stroke-dasharray', `${(v === 3 ? 1 : left) * q.len} ${q.len}`);
        }
        for (const c of S.cars) {
            const setup = st.settings.setup, out = c.r.stops.at(-1).at, back = c.r.km / st.settings.speed - (out - c.r.stops.length * setup);
            let leave = 0, i = 0;
            while (i < c.r.stops.length && t > c.r.stops[i].at)
                leave = c.r.stops[i++].at;
            const arrive = i < c.r.stops.length ? c.r.stops[i].at - setup : out + back, f = arrive > leave ? Math.min(1, (t - leave) / (arrive - leave)) : 1, [a, b] = [c.pts[i], c.pts[i + 1]];
            c.el.setAttribute('transform', `translate(${a[0] + (b[0] - a[0]) * f} ${a[1] + (b[1] - a[1]) * f})`);
            c.el.setAttribute('opacity', t <= 0 || t >= out + back ? '0' : '1');
        }
        $(k + '-lost').textContent = n0(lostBy(S.plan, t));
        $(k + '-taka').textContent = n0(takaBy(S.plan, t));
        const e = eventsBy(S.plan, t);
        $(k + '-ev').textContent = `${S.sites.length ? `${many(dark, 'site')} dark now.` : ''} ${e && t > 0 ? `${hm(e[0])}: ${e[1]}.` : ''}`;
    }
    $('clk').textContent = hm(t);
    const r = $('clock');
    r.max = String(main.hours);
    r.value = String(t);
    $('verdict').textContent = t >= main.hours - .005 ? verdict() : t > 0 ? soFar() : `The cut will last ${hm(main.hours)}. Press Play.`;
}
function soFar() {
    if (!plansNow)
        return '';
    const d = Math.round(lostBy(plansNow.y, clock)) - Math.round(lostBy(plansNow.c, clock)), m = Math.round(takaBy(plansNow.y, clock)) - Math.round(takaBy(plansNow.c, clock));
    return `So far, ${d ? `${n0(Math.abs(d))} ${d > 0 ? 'more' : 'fewer'} customer-hours lost` : 'the same service'} than the planner`.replace('the same service than', 'the same service as') + `, for ${m ? `${n0(Math.abs(m))} taka ${m > 0 ? 'more' : 'less'}` : 'the same cost'}.`;
}
function verdict() {
    if (!plansNow)
        return '';
    const { y, c } = plansNow, d = y.lost - c.lost, m = y.taka - c.taka, D = n0(Math.abs(d)), M = n0(Math.abs(m)) + ' taka', less = c.lost > 0 || y.lost > 0;
    if (!less)
        return 'Nobody lost service, whichever plan you use.';
    if (Math.abs(d) < .5 && Math.abs(m) < .5)
        return 'A draw. Your plan is as good as the planner’s.';
    if (d < -.5 && m <= .5)
        return `You beat the planner: ${D} fewer customer-hours lost, and no extra cost.`;
    if (d < -.5)
        return `You lost ${D} fewer customer-hours, but paid ${M} more. That is ${(m / -d).toFixed(1)} taka for each one saved, and the planner stops at ${n1(st.settings.limit)}.`;
    if (Math.abs(d) < .5)
        return `Same service, but your plan cost ${M} ${m > 0 ? 'more' : 'less'}.`;
    return m >= -.5 ? `The planner lost ${D} fewer customer-hours${m > .5 ? ` and spent ${M} less` : ' for the same money'}. Try other sites.` : `The planner lost ${D} fewer customer-hours, for ${M} more. Try other sites.`;
}
function setClock(t) { clock = Math.max(0, Math.min(main.hours, t)); frame(); }
function stop() { cancelAnimationFrame(timer); timer = 0; $('play').textContent = 'Play'; }
function play() {
    if (clock >= main.hours - .005)
        clock = 0;
    $('play').textContent = 'Pause';
    let last = performance.now();
    const step = (now) => { setClock(clock + Math.min(100, now - last) / 1000 * main.hours / 11); last = now; if (clock >= main.hours)
        stop();
    else
        timer = requestAnimationFrame(step); };
    timer = requestAnimationFrame(step);
}
let lastTest = null;
function drawTest(t) {
    lastTest = t;
    const R = t.rules, N = [['habit', 'Busiest sites, full service'], ['busiest', 'Busiest sites, basic service when needed'], ['shortest', 'Shortest battery, basic service when needed'], ['planner', 'The planner']], mx = Math.max(1, ...N.map(q => R[q[0]].total));
    $('q-sub').textContent = `Two random cuts a day for 14 days, from ${hm(Math.min(...t.hours))} to ${hm(Math.max(...t.hours))} long. No rule knows the length in advance, and batteries carry over from one cut to the next.`;
    $('q-bars').innerHTML = N.map(([k, l]) => `<section class="${k === 'planner' ? 'me' : ''}"><div><b>${l}</b><b>${n0(R[k].total)} lost</b></div><i style="width:${R[k].total / mx * 100}%"></i><span class="soft">${tk(R[k].taka)}, ${many(R[k].pgs, 'PG')} sent</span></section>`).join('');
    const d = R.shortest.lost.map((v, i) => v - R.planner.lost[i]), win = d.filter(v => v > .5).length, bad = d.filter(v => v < -.5).length, svg = $('q-svg'), W = svg.clientWidth, H = 250, m = Math.max(1, ...d.map(Math.abs)), w = W / d.length;
    $('q-h').textContent = `Against “shortest battery first”, the planner is better in ${win} cuts and worse in ${bad}`;
    if (W)
        svg.innerHTML = `<line x1="0" x2="${W}" y1="${H / 2}" y2="${H / 2}" stroke="#a3a8ac"/>` + d.map((v, i) => { const h = Math.abs(v) / m * (H / 2 - 24); return `<rect x="${i * w + 1.5}" y="${v > 0 ? H / 2 - h : H / 2}" width="${Math.max(1, w - 3)}" height="${h}" fill="${v > 0 ? 'var(--acc)' : 'var(--red)'}"/>`; }).join('') + `<text x="0" y="13" fill="var(--soft)" font-size="13">Planner better, up to ${n0(Math.max(0, ...d))} customer-hours</text><text x="0" y="${H - 4}" fill="var(--soft)" font-size="13">Planner worse, up to ${n0(Math.max(0, ...d.map(v => -v)))}</text>`;
    const s = R.shortest, p = R.planner, a = s.total ? (1 - p.total / s.total) * 100 : 0, b = s.taka ? (1 - p.taka / s.taka) * 100 : 0;
    $('q-note').textContent = `One bar for each cut. In total the planner loses ${n0(Math.abs(a))}% ${a >= 0 ? 'fewer' : 'more'} customer-hours than that rule and spends ${n0(Math.abs(b))}% ${b >= 0 ? 'less' : 'more'}.`;
}
const PAGES = ['replay', 'today', 'what-if', 'site-fixes', 'month-review', 'summary', 'inputs'];
function page() {
    const h = PAGES.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'replay';
    PAGES.forEach(p => $('p-' + p).hidden = p !== h);
    document.querySelectorAll('#nav a').forEach(a => a.getAttribute('href') === '#' + h ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
    const cur = document.querySelector('#nav [aria-current]');
    $('nav').scrollLeft = cur.offsetLeft - $('nav').offsetLeft - 60;
    if (h !== 'replay')
        stop();
    if (main) {
        drawMap(current());
        buildScenes();
        if (lastTest)
            drawTest(lastTest);
        void whatIf().catch(fail);
    }
}
function draw() {
    $('mark').textContent = st.edited ? 'Values changed by you. Prices and sites you have not changed are demo values.' : 'Demo data: invented sites, positions, trips and prices.';
    $('foot').textContent = `Calculated by the ${python ? 'Python engine on this computer' : 'browser version of the Python engine'}. Not included: traffic jams, fuel already in PGs, second trips by the same vehicle, and neighbours that are down themselves.`;
    drawToday();
    drawWhatFields();
    drawFixes();
    drawReview();
    drawInputs();
    drawSummary();
}
async function copy(b, text) { const t = b.textContent; try {
    await navigator.clipboard.writeText(text);
    b.textContent = 'Copied';
}
catch {
    b.textContent = 'Copying is blocked here';
} setTimeout(() => b.textContent = t, 1600); }
function paste(id, msg, cols) {
    const rows = $(id).value.split(/\r?\n/).filter(l => l.trim()).map(l => l.split(l.includes('\t') ? '\t' : ',').map(c => c.trim()));
    if (rows.length && !rows[0].slice(2, 5).some(c => c && Number.isFinite(+c)))
        rows.shift();
    const bad = rows.findIndex(r => r.length < cols);
    if (!rows.length || bad >= 0) {
        $(msg).textContent = rows.length ? `Row ${bad + 1} has ${rows[bad].length} columns, but ${cols} are needed.` : 'Paste at least one row.';
        return null;
    }
    $(msg).textContent = `${many(rows.length, 'row')} loaded.`;
    return rows;
}
const yes = (v) => /^(y|yes|true|1)$/i.test(v);
document.addEventListener('change', e => {
    const t = e.target, d = t.dataset;
    if (d.lock) {
        st.sites[+d.lock].lock = t.value;
        return void update();
    }
    if (d.s && d.k) {
        const s = st.sites[+d.s];
        s[d.k] = t.type === 'checkbox' ? t.checked : d.k === 'id' ? t.value : num(t.value, SITE[d.k]);
        return void update();
    }
    if (d.l && d.k) {
        const l = st.log[+d.l];
        l[d.k] = LOG[d.k] ? num(t.value, LOG[d.k]) : t.value;
        return void update();
    }
    if (d.k) {
        const v = num(t.value, SETTINGS[d.k]);
        st.settings[d.k] = ['pgs', 'vehicles', 'perVehicle'].includes(d.k) ? Math.trunc(v) : v;
        delete st.what[d.k];
        void update();
    }
});
for (const ev of ['click', 'keydown'])
    $('y-map').addEventListener(ev, e => { const g = e.target.closest('[data-pick]'), key = e.key; if (!g || ev === 'keydown' && key !== 'Enter' && key !== ' ')
        return; e.preventDefault(); pick(g.dataset.pick); });
$('clock').addEventListener('input', e => { stop(); setClock(+e.target.value); });
$('p-low').addEventListener('change', e => { st.low = e.target.checked; save(); replay().catch(fail); });
document.addEventListener('input', e => { const t = e.target, k = t.dataset.w; if (!k)
    return; st.what[k] = +t.value; $('wo' + k).textContent = t.value; save(); whatIf().catch(fail); });
document.addEventListener('click', e => {
    const t = e.target.closest('button');
    if (!t)
        return;
    const d = t.dataset;
    if (d.delS) {
        st.sites.splice(+d.delS, 1);
        void update();
    }
    else if (d.delL) {
        st.log.splice(+d.delL, 1);
        void update();
    }
    else if (t.id === 'play')
        timer ? stop() : play();
    else if (d.pick)
        pick(d.pick);
    else if (t.id === 'p-busy') {
        st.picks = null;
        save();
        replay().catch(fail);
    }
    else if (t.id === 'p-clear') {
        st.picks = [];
        save();
        replay().catch(fail);
    }
    else if (t.id === 'copyD')
        void copy(t, current().routes.map(r => `Vehicle ${r.vehicle} (${n1(r.km)} km): ` + r.stops.map((s, i) => `${i + 1}. ${name(s.site)}, ready after ${hm(s.at)}`).join('; ')).concat(current().sites.filter(s => s.at === null && s.basic > .01).map(s => `${name(s.site)}: ${advice(current(), s)[1]}`)).join('\n'));
    else if (t.id === 'copyS')
        void copy(t, summary().map(q => q.join('\n')).join('\n\n') + (st.edited ? '' : '\n\nBased on demo data, not real savings.'));
    else if (t.id === 'w-reset') {
        st.what = {};
        drawWhatFields();
        save();
        whatIf().catch(fail);
    }
    else if (t.id === 'w-use') {
        Object.assign(st.settings, st.what);
        st.what = {};
        void update();
    }
    else if (t.id === 'r-add') {
        st.log.push({ date: '', site: '', cut: 0, battery: 0, pgHours: 0, litres: 0, km: 0 });
        void update();
    }
    else if (t.id === 'i-add') {
        st.sites.push({ id: `SITE-${st.sites.length + 1}`, customers: 500, battery: 3, charge: 100, cover: 0, cuts: 30, lat: st.settings.depotLat, lon: st.settings.depotLon, down: true, fixed: false, basicOk: true, lock: 'auto' });
        void update();
    }
    else if (t.id === 'i-demo') {
        st = demo();
        void update(false);
    }
    else if (t.id === 'i-copy')
        void copy(t, ['Site\tCustomers\tBattery hours\tCharge %\tNeighbour cover %\tCuts per summer\tLatitude\tLongitude\tGrid down\tOwn generator\tBasic allowed', ...st.sites.map(s => [s.id, s.customers, s.battery, s.charge, s.cover, s.cuts, s.lat, s.lon, ...[s.down, s.fixed, s.basicOk].map(b => b ? 'yes' : 'no')].join('\t'))].join('\n'));
    else if (t.id === 'i-load') {
        const r = paste('i-paste', 'i-msg', 11);
        if (r) {
            st.sites = r.map(c => ({ id: c[0], ...Object.fromEntries(['customers', 'battery', 'charge', 'cover', 'cuts', 'lat', 'lon'].map((k, i) => [k, num(c[i + 1], SITE[k])])), down: yes(c[8]), fixed: yes(c[9]), basicOk: yes(c[10]), lock: 'auto' }));
            void update();
        }
    }
    else if (t.id === 'r-load') {
        const r = paste('r-paste', 'r-msg', 7);
        if (r) {
            st.log = r.map(c => ({ date: c[0], site: c[1], ...Object.fromEntries(LK.map((k, i) => [k, num(c[i + 2], LOG[k])])) }));
            void update();
        }
    }
});
addEventListener('hashchange', page);
const mapSize = new ResizeObserver(() => { if (main)
    drawMap(current()); });
mapSize.observe($('map'));
const sceneSize = new ResizeObserver(() => buildScenes());
sceneSize.observe($('y-map'));
const boot = (d) => { st = load(d); page(); void update(false); };
const hot = window.claude?.hot;
hot?.ready ? hot.ready(boot) : boot(hot?.data);
