// Node.js server: serves the screens and passes each request to the Python engine. No packages needed at run time.
import { spawn, spawnSync } from 'node:child_process';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../../', import.meta.url)), port = Number(process.env.PORT ?? 4173);
const files = {
    '/': ['public/index.html', 'text/html'], '/web/app.js': ['dist/web/app.js', 'text/javascript'],
    '/shared/engine.js': ['dist/shared/engine.js', 'text/javascript'], '/shared/demo.js': ['dist/shared/demo.js', 'text/javascript'],
};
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
let engine = null, waiting = [];
function start() {
    const p = spawn(python, ['-u', 'engine/planner.py', '--serve'], { cwd: root });
    engine = p;
    createInterface({ input: p.stdout }).on('line', l => waiting.shift()?.done(l));
    p.stderr.on('data', d => console.error(String(d)));
    p.stdin.on('error', () => { });
    const ended = () => { if (engine !== p)
        return; engine = null; waiting.splice(0).forEach(w => w.fail(new Error('The Python engine stopped.'))); };
    p.on('exit', ended);
    p.on('error', ended);
    return p;
}
// The engine answers in order, one line per request, so a queue is enough.
const ask = (body) => new Promise((done, fail) => { const p = engine ?? start(); waiting.push({ done, fail }); p.stdin.write(JSON.stringify(body) + '\n'); });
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
            return send(200, 'application/json', await ask(body));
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
