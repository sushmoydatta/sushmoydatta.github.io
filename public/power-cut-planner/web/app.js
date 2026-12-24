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
    basicPower: 'Basic service power (%)', basicLoss: 'Basic service loss (%)', batteryPrice: 'Battery price per backup hour (taka)', genPrice: 'Fixed generator price (taka)', years: 'Years to compare', tolerance: 'Fuel tolerance (%)', depotLat: 'Depot latitude', depotLon: 'Depot longitude', extraBattery: 'Extra battery at every site (hours)',
};
const defaults = () => Object.fromEntries(Object.entries(SETTINGS).map(([k, r]) => [k, r[0]]));
const demo = () => ({ settings: defaults(), sites: structuredClone(demoSites), log: structuredClone(demoLog), what: {}, edited: false });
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
        return [`<b>${esc(name(s.site))}</b>`, n0(st.sites[s.site].customers), `<span class="act ${a === 'Send PG' || a === 'No help' ? 'red' : ''}">${a}</span>`, w, `<select id="k${s.site}" data-lock="${s.site}" aria-label="Your call for ${esc(name(s.site))}">${[['auto', 'Planner decides'], ['send', 'Send PG'], ['skip', 'No PG']].map(o => `<option value="${o[0]}" ${o[0] === l ? 'selected' : ''}>${o[1]}</option>`).join('')}</select>`];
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
    const lines = p.routes.map(r => `<polyline points="${[D, ...r.stops.map(s => pos(s.site)), D].map(q => q.map(v => v.toFixed(1)).join()).join(' ')}" fill="none" stroke="var(--red)" stroke-width="2.5" ${r.vehicle % 2 ? '' : 'stroke-dasharray="7 5"'}/>`).join('');
    const dots = st.sites.map((s, i) => {
        const [x, y] = pos(i), q = plan.get(i), R = 5 + Math.sqrt(Math.max(0, s.customers)) / 5;
        const fill = !q ? 'var(--panel)' : q.at !== null ? 'var(--red)' : q.dark > .01 || q.basic > .01 ? 'var(--mid)' : 'var(--ink)';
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
    k.innerHTML = [['--red', 'PG sent'], ['--mid', 'Basic or dark'], ['--ink', 'Battery is enough'], ['--panel', 'Grid or own generator']].map(q => `<span style="display:inline-block;margin-right:14px"><span style="display:inline-block;width:12px;height:12px;border-radius:50%;border:1px solid var(--ink);background:var(${q[0]});margin-right:5px"></span>${q[1]}</span>`).join('') + 'Lines show the order of stops, not roads.';
}
const WHAT = [['pgs', 0, 8, 1], ['vehicles', 0, 6, 1], ['cut', 1, 12, .5], ['fuel', 60, 200, 5], ['extraBattery', 0, 4, .5]];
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
        svg.innerHTML = w.curve.map((v, i) => { const h = v.lost / mx * (H - 60), x = i * step + 3; return `<rect x="${x}" y="${H - 30 - h}" width="${step - 6}" height="${h}" fill="${v.pgs === q.pgs ? 'var(--red)' : 'var(--mid)'}"/><text x="${x + step / 2 - 3}" y="${H - 36 - h}" text-anchor="middle" font-size="13" fill="var(--ink)">${v.lost >= 1e4 ? n0(v.lost / 1000) + 'k' : n0(v.lost)}</text><text x="${x + step / 2 - 3}" y="${H - 10}" text-anchor="middle" font-size="14" fill="var(--ink)">${v.pgs}</text>`; }).join('');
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
    put('x-table', table(['Site', 'Battery short by', 'Cuts per summer', `PG trips, ${y} yr`, `Battery, ${y} yr`, `Generator, ${y} yr`, 'Cheapest', 'Pays back in'], f.map(x => [`<b>${esc(name(x.site))}</b>`, hm(x.gap), n0(st.sites[x.site].cuts), n0(x.cost.pg), n0(x.cost.battery), n0(x.cost.generator), `<b class="${x.best === 'pg' ? '' : 'red'}">${FIX[x.best]}</b>`, x.payback === null ? 'No purchase' : `${n1(x.payback)} yr`]), [1, 2, 3, 4, 5, 7]));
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
    put('f-all', Object.keys(LABEL).filter(k => k !== 'extraBattery').map(k => field(k, st.settings[k], 'a')).join(''));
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
const PAGES = ['today', 'what-if', 'site-fixes', 'month-review', 'summary', 'inputs'];
function page() {
    const h = PAGES.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'today';
    PAGES.forEach(p => $('p-' + p).hidden = p !== h);
    document.querySelectorAll('#nav a').forEach(a => a.getAttribute('href') === '#' + h ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
    const cur = document.querySelector('#nav [aria-current]');
    $('nav').scrollLeft = cur.offsetLeft - $('nav').offsetLeft - 60;
    if (main) {
        drawMap(current());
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
const boot = (d) => { st = load(d); page(); void update(false); };
const hot = window.claude?.hot;
hot?.ready ? hot.ready(boot) : boot(hot?.data);
