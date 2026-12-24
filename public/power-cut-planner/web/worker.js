// Runs the browser engine away from the page, so a long calculation never freezes the screens.
import { run } from '../shared/engine.js';
const port = self;
port.onmessage = e => { try {
    port.postMessage({ ok: true, result: run(e.data) });
}
catch (x) {
    port.postMessage({ ok: false, error: x.message });
} };
