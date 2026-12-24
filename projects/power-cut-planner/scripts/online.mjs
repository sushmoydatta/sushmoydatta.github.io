// Copies the built screens to the folder that GitHub Pages serves.
import { cpSync } from 'node:fs';
const out = '../../public/power-cut-planner/';
cpSync('public/index.html', out + 'index.html');
for (const f of ['web/app.js', 'web/ask.js', 'web/worker.js', 'shared/engine.js', 'shared/demo.js', 'shared/replay.js']) cpSync('dist/' + f, out + f);
