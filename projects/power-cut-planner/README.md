# Summer power cut planner

Plans portable generator (PG) trips, service levels and long-term site fixes for power cuts. It opens with invented demo data. No company data is used.

**Live version:** https://sushmoydatta.github.io/power-cut-planner/

The live page runs the JavaScript copy of the engine in background workers, because GitHub Pages cannot run Python or Node.js. On your own computer, the Python engine does the calculations.

## Run it

1. Install [Node.js](https://nodejs.org) 18 or newer and [Python](https://python.org) 3.8 or newer. On Windows, tick "Add Python to PATH".
2. On Windows, double-click `start-windows.bat`. On other systems, run `npm start`.
3. Open http://localhost:4173. If the page opened too early, refresh it.

It needs no other packages and is reachable only from your own computer. Only the web fonts come from the internet, and it works without them.

## What each part does

| Part | Language | Job |
|---|---|---|
| `engine/planner.py` | Python | All calculations: dispatch, service level, costs, payback, trip review |
| `src/server/server.ts` | TypeScript on Node.js | Serves the screens and passes requests to Python |
| `src/web/app.ts` | TypeScript | The seven screens |
| `src/shared/engine.ts` | TypeScript | Copy of the engine, for the online version that has no server |
| `src/shared/replay.ts` | TypeScript | What each site is doing, and what a plan has cost, at any moment of the replay |
| `src/web/ask.ts`, `worker.ts` | TypeScript | Send requests to the engine and drop the ones that are out of date |
| `dist/` | JavaScript | Built from `src/`; this is what runs |

## Change it

Run `npm install` once, edit files in `src/`, then run `npm run build`. If you change a formula, change `planner.py` and `engine.ts` together, then run `npm test`. The tests compare both engines, check the replay totals, speed and local server, and drive the screens in Edge or Chrome if one is installed.

To update the live page, run `npm run online`, then commit and push.

## How it calculates

- **Planned time** = expected cut + safety margin.
- **Customer-hours lost** = customers x (hours dark x (1 - neighbour cover) + hours on basic service x basic service loss).
- **Service level**: a site drops to basic only for as long as its battery needs to last the planned time.
- **PG trips**: the planner adds the most useful stop, then keeps swapping stops and trying unused sites while the plan improves. Very large searches stop after a fixed amount of work and keep the best plan so far. A trip must save customer-hours for less than your limit in taka each.
- **Trip cost** = km x vehicle cost + crew cost + PG hours x litres per hour x fuel price.
- **Replay** plays your picks and the planner's plan on the same cut. The planner counts customer-hours lost plus taka divided by your limit, so it can lose slightly more service when a trip costs too much.
- **14-day test** runs four rules through the same 28 random cuts. No rule knows a cut's length in advance.
- **Site fixes** compare PG trips, extra battery and a fixed generator over the years you set, assuming every cut lasts the planned time.
- **Month review**: a trip is avoidable if the battery outlasted the cut. Fuel needs checking if the claim is above expected use plus the tolerance.

## Limits

All default prices, speeds and fuel rates are demo values. The planner leaves out traffic jams, fuel already in PGs, second trips by the same vehicle, crew shifts, and neighbours that are down themselves. It suggests; a person decides.
