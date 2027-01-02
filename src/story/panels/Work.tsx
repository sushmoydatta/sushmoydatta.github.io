/* Chattogram's operations centre, then Grameenphone: the office, the desk, root causes and spectrum.
   Nothing here shows a real building, site or holding. */
import { Desk, Floor, Label, Screen, Seated, Standing, Sun, cream, from, gold, green, plum, red, run, slide, until } from "./kit";

const rand = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

const r = rand(77);
const BLOCKS = Array.from({ length: 12 }, (_, i) => ({ x: 20 + i * 80, h: 130 + r() * 250 }));
const DEVICES = BLOCKS.flatMap((b) =>
  Array.from({ length: Math.floor(b.h / 30) }, (_, j) => [b.x + 16 + (j % 2) * 30, 600 - b.h + 22 + j * 27]),
);

export function Night() {
  return (
    <g>
      {Array.from({ length: 60 }, (_, i) => (
        <circle key={i} cx={-300 + ((i * 619) % 1600)} cy={-200 + ((i * 131) % 520)} r={1.5 + (i % 3)} fill={cream} />
      ))}
      {BLOCKS.map((b) => (
        <rect key={b.x} x={b.x} y={620 - b.h} width="62" height={b.h} rx="6" fill="#0f0d28" />
      ))}
      {DEVICES.map(([x, y], i) => (
        <rect key={i} className="blink" style={{ animationDelay: `${(i % 17) * -0.23}s` }} x={x} y={y} width="9" height="9" rx="2" fill={i % 5 ? "#ffd27a" : green} />
      ))}
      <Floor />
      {/* one device fails, then is fixed */}
      <g style={from(0.2)}>
        <g style={until(0.68)}>
          <circle className="ring" cx="505" cy="380" r="30" fill="none" stroke={red} strokeWidth="5" />
          <circle cx="505" cy="380" r="15" fill={red} />
          <Label x={505} y={325} fill="#ffb0a8">Link down</Label>
        </g>
        <g style={from(0.68)}>
          <circle cx="505" cy="380" r="15" fill={green} />
          <Label x={505} y={325} fill={green}>Restored</Label>
        </g>
      </g>
      <Label x={500} y={90} fill={cream} size={34}>300+ devices, day and night</Label>
    </g>
  );
}

const WALL = [0, 1, 2, 3, 4, 5];

export function Control() {
  return (
    <g>
      <Floor />
      {WALL.map((i) => {
        const x = 90 + (i % 3) * 220;
        const y = 80 + Math.floor(i / 3) * 150;
        return (
          <g key={i} transform={`translate(${x} ${y})`}>
            <rect width="200" height="130" rx="10" fill={plum} />
            <rect x="8" y="8" width="184" height="114" rx="5" fill="#17142f" />
            {i % 2 ? (
              <path className="march" d={`M20 ${80 - i * 4}L50 70L74 88L104 48L130 66L156 36L180 58`} fill="none" stroke="#7fd0ff" strokeWidth="4" strokeDasharray="26 6" />
            ) : (
              Array.from({ length: 18 }, (_, k) => <circle key={k} className="blink" style={{ animationDelay: `${(k % 7) * -0.4}s` }} cx={28 + (k % 6) * 29} cy={32 + Math.floor(k / 6) * 32} r="7" fill={green} />)
            )}
            {i === 4 && (
              <g style={from(0.3)}>
                <g style={until(0.75)}>
                  <circle cx="86" cy="64" r="12" fill={red} className="throb" />
                </g>
              </g>
            )}
          </g>
        );
      })}
      <Desk x={330} y={470} w={440} />
      <g transform="translate(390 372) scale(0.4)">
        <Screen>
          <path d="M30 60h200M30 100h260M30 140h170" stroke="#7fd0ff" strokeWidth="14" />
        </Screen>
      </g>
      <g transform="translate(680 490)">
        <Seated />
      </g>
    </g>
  );
}

export function Office() {
  return (
    <g>
      <Sun x={890} y={70} />
      <Floor />
      <path d="M250 620V130L640 50V620Z" fill="#8fc3d9" />
      <path d="M640 50L800 140V620H640Z" fill="#5c94b0" />
      <g stroke="#e9f7fb" strokeWidth="4" fill="none" opacity="0.85">
        {Array.from({ length: 8 }, (_, i) => (
          <path key={i} d={`M250 ${180 + i * 55}L640 ${112 + i * 55}L800 ${196 + i * 55}`} />
        ))}
        {[315, 380, 445, 510, 575].map((x) => (
          <path key={x} d={`M${x} ${130 - (x - 250) * 0.205}V620`} />
        ))}
        <path d="M720 95V620" />
      </g>
      <path d="M280 590L470 150L520 140L330 590Z" fill="#fff" opacity="0.22" />
      <rect x="380" y="520" width="150" height="100" fill="#21495e" />
      <path d="M455 520v100" stroke="#e9f7fb" strokeWidth="4" />
      <rect x="360" y="504" width="190" height="18" rx="6" fill={cream} />
      {[110, 880].map((x) => (
        <g key={x}>
          <rect x={x - 7} y="520" width="14" height="100" fill="#6d4a3a" />
          <circle cx={x} cy="500" r="58" fill="#3f7a58" />
        </g>
      ))}
      {/* walking up to the door */}
      <g style={slide(-240, 0, 0.05, 0.85)}>
        <g transform="translate(760 636) scale(0.78)">
          <Standing />
        </g>
      </g>
    </g>
  );
}

export function MyDesk() {
  return (
    <g>
      <rect x="40" y="60" width="300" height="240" rx="12" fill="#bfe0ea" />
      <path d="M190 60v240M40 180h300" stroke={cream} strokeWidth="10" />
      <Floor />
      <Desk x={90} w={680} />
      <g transform="translate(220 170) scale(1.08)">
        <Screen>
          <text x="18" y="30" fontSize="18" fontWeight="700" fill={cream}>Alarms</text>
          {Array.from({ length: 7 }, (_, i) => (
            <g key={i} style={from(0.06 + i * 0.09)}>
              <circle cx="26" cy={54 + i * 24} r="6" fill={i % 3 === 0 ? red : "#ffd27a"} />
              <rect x="42" y={49 + i * 24} width={150 + ((i * 53) % 90)} height="10" rx="4" fill="#8f86b8" />
              <rect x="292" y={49 + i * 24} width="34" height="10" rx="4" fill="#5a527f" />
            </g>
          ))}
        </Screen>
      </g>
      <g transform="translate(720 490)">
        <Seated />
      </g>
      <g transform="translate(140 410)">
        <rect width="46" height="48" rx="8" fill="#c8332b" />
        <path d="M46 10q24 12 0 28" fill="none" stroke="#c8332b" strokeWidth="8" />
      </g>
    </g>
  );
}

/* Alarms fall, then gather into chains, each under one cause. */
const s = rand(5);
const CAUSES = [200, 500, 800];
const ALARMS = Array.from({ length: 30 }, (_, i) => {
  const c = i % 3;
  const n = Math.floor(i / 3);
  const end = n === 0 ? [CAUSES[c], 210] : [CAUSES[c] - 78 + ((n - 1) % 3) * 78, 340 + Math.floor((n - 1) / 3) * 85];
  const start = [60 + s() * 880, 90 + s() * 440];
  return { c, n, start, end, dy: 500 + s() * 300 };
});

export function RootCause() {
  const gather = run(0.34, 0.66);
  return (
    <g>
      <Floor />
      <g style={from(0.66)}>
        {ALARMS.filter((a) => a.n > 0).map((a, i) => {
          const parent = a.n <= 3 ? [CAUSES[a.c], 210] : ALARMS[(a.n - 3) * 3 + a.c].end;
          return <path key={i} d={`M${parent}L${a.end}`} stroke={plum} strokeWidth="4" />;
        })}
      </g>
      {ALARMS.map((a, i) => (
        <g key={i} style={{ transform: `translate(calc(${a.end[0]}px + (1 - ${gather}) * ${a.start[0] - a.end[0]}px), calc(${a.end[1]}px + (1 - ${gather}) * ${a.start[1] - a.end[1]}px - (1 - ${run(0, 0.3)}) * ${a.dy}px))` }}>
          <rect x={a.n ? -22 : -32} y={a.n ? -18 : -27} width={a.n ? 44 : 64} height={a.n ? 36 : 54} rx="9" fill={a.n ? "#fbf0dc" : "#c8332b"} stroke={plum} strokeWidth="4" />
          <path d="M0-9V3M0 10v1" stroke={a.n ? "#c8332b" : cream} strokeWidth="5" strokeLinecap="round" />
        </g>
      ))}
      <g style={until(0.4)}>
        <Label x={500} y={90}>6.3M+ alarms</Label>
      </g>
      <g style={from(0.7)}>
        <Label x={500} y={90}>Each chain leads back to one cause</Label>
        {CAUSES.map((x) => (
          <circle key={x} className="ring" cx={x} cy="210" r="46" fill="none" stroke="#c8332b" strokeWidth="5" />
        ))}
        <Label x={500} y={600} size={26}>119K+ incidents, 16K+ recurring root causes</Label>
      </g>
    </g>
  );
}

/* Four operators' shelves along one dial. Blocks are made up; one moves to try a scenario. */
const OPS = [
  { name: "Operator A", color: "#e4605a", blocks: [[0, 90], [300, 70], [560, 60]] },
  { name: "Operator B", color: "#f0a043", blocks: [[100, 70], [380, 100]] },
  { name: "Operator C", color: "#5aa37c", blocks: [[180, 60], [630, 80]] },
  { name: "Operator D", color: "#6a78c9", blocks: [[250, 40], [490, 60]] },
];

export function Spectrum() {
  return (
    <g>
      <Floor y={650} />
      {OPS.map((o, i) => (
        <g key={o.name}>
          <g style={from(i * 0.08)}>
            <rect x="110" y={130 + i * 100} width="800" height="74" rx="14" fill={plum} opacity="0.14" />
            {o.blocks.map(([x, w]) => (
              <rect key={x} x={280 + x * 0.86} y={138 + i * 100} width={w * 0.86} height="58" rx="9" fill={o.color} />
            ))}
          </g>
          <Label x={130} y={176 + i * 100} anchor="start" size={24}>{o.name}</Label>
        </g>
      ))}
      {/* the scenario: one free block is offered to Operator D */}
      <g style={slide(0, 300, 0.62, 0.85)}>
        <g style={from(0.5)}>
          <rect x="830" y="138" width="66" height="58" rx="9" fill={gold} stroke={plum} strokeWidth="5" strokeDasharray="9 7" />
        </g>
      </g>
      {/* the dial */}
      <path d="M280 560H890" stroke={plum} strokeWidth="6" />
      <path d={Array.from({ length: 25 }, (_, i) => `M${280 + i * 25} 560v${i % 4 ? 14 : 28}`).join("")} stroke={plum} strokeWidth="3" />
      <g style={slide(580, 0, 0.1, 0.6)}>
        <path d="M290 112V590" stroke="#c8332b" strokeWidth="5" />
        <circle cx="290" cy="603" r="18" fill="#c8332b" />
      </g>
      <Label x={540} y={80}>Who holds which part of the airwaves</Label>
      <text x="540" y="640" textAnchor="middle" fontSize="22" fill={plum}>frequency. The blocks are made up for this drawing.</text>
    </g>
  );
}
