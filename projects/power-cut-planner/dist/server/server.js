// Node.js server: serves the screens and passes each request to the Python engine. No packages needed at run time.
import { spawn, spawnSync } from 'node:child_process';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../../', import.meta.url)), port = Number(process.env.PORT ?? 4173);
const files = { '/': ['public/index.html', 'text/html'] };
for (const f of ['web/app.js', 'web/ask.js', 'web/worker.js', 'shared/engine.js', 'shared/demo.js', 'shared/replay.js'])
    files['/' + f] = ['dist/' + f, 'text/javascript'];
function findPython() {
    for (const name of [process.env.PYTHON, 'python3', 'python', 'py'].filter(Boolean)) {
        const r = spawnSync(name, ['-c', 'import sys; print(sys.version_info >= (3, 8))'], { encoding: 'utf8' });
        if (r.stdout?.trim() === 'True')
            return name;
    }
    console.error('Python 3.8 or newer was not found. Install it from python.org, then run this again.');
    process.exit(1);
}
const python = findPython();
/** One Python engine that answers one request at a time. If the page gives up on the running request, that engine is stopped and a new one takes over. */
class Lane {
    engine = null;
    now = null;
    queue = [];
    add(job) { this.queue.push(job); this.next(); }
    drop(job) {
        if (this.now !== job) {
            this.queue = this.queue.filter(j => j !== job);
            return;
        }
        const p = this.engine;
        this.engine = this.now = null;
        p?.kill();
        this.next();
    }
    next() { if (this.now || !this.queue.length)
        return; this.now = this.queue.shift(); (this.engine ?? this.start()).stdin.write(this.now.body + '\n'); }
    start() {
        const p = spawn(python, ['-u', 'engine/planner.py', '--serve'], { cwd: root });
        this.engine = p;
        createInterface({ input: p.stdout }).on('line', l => { if (this.engine !== p)
            return; const j = this.now; this.now = null; j?.done(l); this.next(); });
        p.stderr.on('data', d => console.error(String(d)));
        p.stdin.on('error', () => { });
        const ended = () => { if (this.engine !== p)
            return; const j = this.now; this.engine = this.now = null; j?.fail(new Error('The Python engine stopped.')); this.next(); };
        p.on('exit', ended);
        p.on('error', ended);
        return p;
    }
}
// Each kind of request has its own engine, so a long 14-day test never holds up a new plan.
const lanes = { main: new Lane(), yours: new Lane(), whatif: new Lane(), test: new Lane() };
createServer(async (req, res) => {
    const send = (code, type, body) => res.writeHead(code, { 'content-type': type + '; charset=utf-8', 'cache-control': 'no-store' }).end(body);
    const path = (req.url ?? '/').split('?')[0];
    try {
        if (path === '/api/run' && req.method === 'POST') {
            if (!req.headers['content-type']?.startsWith('application/json'))
                return send(415, 'text/plain', 'Send JSON');
            const parts = [];
            let size = 0;
            for await (const c of req) {
                size += c.length;
                if (size > 2e6)
                    return send(413, 'text/plain', 'Too much data');
                parts.push(c);
            }
            let body;
            try {
                body = JSON.parse(Buffer.concat(parts).toString());
            }
            catch {
                return send(400, 'text/plain', 'Not valid JSON');
            }
            const kind = body?.only, lane = kind === 'yours' || kind === 'whatif' || kind === 'test' ? lanes[kind] : lanes.main;
            return send(200, 'application/json', await new Promise((done, fail) => { const job = { body: JSON.stringify(body), done, fail }; res.on('close', () => { if (!res.writableEnded) {
                lane.drop(job);
                fail(new Error('Cancelled'));
            } }); lane.add(job); }));
        }
        const f = files[path];
        if (!f || req.method !== 'GET')
            return send(404, 'text/plain', 'Not found');
        let body = await readFile(root + f[0]);
        if (path === '/')
            body = body.toString().replace('data-engine="browser"', 'data-engine="python"');
        send(200, f[1], body);
    }
    catch (e) {
        send(500, 'text/plain', e.message);
    }
}).listen(port, '127.0.0.1', () => console.log(`Summer power cut planner is ready: http://localhost:${port}\nPress Ctrl+C to stop.`));
