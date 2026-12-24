// Copies the built screens to the folder that GitHub Pages serves.
import { cpSync } from 'node:fs';
const out = '../../public/power-cut-planner/';
cpSync('public/index.html', out + 'index.html');
for (const f of ['web/app.js', 'shared/engine.js', 'shared/demo.js']) cpSync('dist/' + f, out + f);
