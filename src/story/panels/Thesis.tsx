/* The two theses, both simulations: the patch antenna at the design desk and in imagined use,
   then the signal before and after the surface, and the two learning methods side by side. */
import { Desk, Floor, Head, Label, Screen, Seated, cream, from, gold, green, plum, red, run, slide, until } from "./kit";

const patch = "M-34-40H34V26H11V8H4V26H-4V8H-11V26H-34Z";

export function Design() {
  return (
    <g>
      <Floor />
      <Desk />
      <g transform="translate(200 160)">
        <Screen>
          <g transform="translate(74 74)">
            <rect x="-56" y="-56" width="112" height="112" rx="8" fill="#17493b" />
            <path d={patch} fill="#f0a868" />
            <path d="M-4 26V56H4V26Z" fill="#f0a868" />
          </g>
          <path d="M160 28H322M160 60H322M160 92H322M160 28V124" stroke="#4b4676" fill="none" />
          <path className="trace" pathLength="100" d="M160 40L196 42L218 48L232 72L242 122L252 72L268 46L290 40L322 38" fill="none" stroke="#ffd27a" strokeWidth="4" style={{ strokeDasharray: 100, strokeDashoffset: `calc(100 - ${run(0.05, 0.55)} * 100)` }} />
          <g transform="translate(170 176)" style={from(0.5)}>
            <path d="M-128 20H130" stroke="#4b4676" />
            <path d="M0 20C-70 6-66-40 0-40S70 6 0 20Z" fill="#ff8a7a" opacity="0.8" />
            <path d="M0 20C-34 12-30-14 0-14S34 12 0 20Z" fill="#ffd27a" />
          </g>
          <text x="241" y="142" textAnchor="middle" fontSize="15" fill={cream}>2.4 GHz</text>
        </Screen>
      </g>
      <g transform="translate(700 490)">
        <Seated />
      </g>
      <Label x={370} y={115}>The antenna, designed and simulated</Label>
    </g>
  );
}

const heart = "M0 0H30L40-10L50 0H66L76-44L92 36L104 0H122L134-14L146 0H190";

export function Wearer() {
  return (
    <g>
      <Floor />
      {/* an armchair and an older person, wearing the antenna */}
      <path d="M120 300Q110 270 150 270H200Q230 270 230 300V470H380V420Q420 410 420 450V560H400V620H380V560H150V620H130V560H120Z" fill="#8e5a78" />
      <g strokeLinecap="round" strokeLinejoin="round" fill="none">
        <path d="M250 496H390L392 606" stroke="#5f6f6a" strokeWidth="36" />
        <path d="M392 612h34" stroke={plum} strokeWidth="18" />
      </g>
      <path d="M206 368Q240 346 276 368Q292 430 280 506H204Q190 430 206 368Z" fill="#9fc7b5" />
      <g transform="translate(246 322) scale(-1.15 1.15)">
        <Head hair="#e8e4ee" skin="#c28763" />
      </g>
      <path d="M252 392L282 448L348 432" stroke="#9fc7b5" strokeWidth="24" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="362" cy="429" r="12" fill="#c28763" />
      <rect x="330" y="420" width="22" height="22" rx="6" fill="#c9c6d8" stroke={plum} strokeWidth="3" />

      {/* the reading travels to a phone */}
      <g fill="none" stroke={plum} strokeWidth="5" strokeLinecap="round" style={from(0.2)}>
        <path className="march" d="M356 400C440 250 560 230 660 300" strokeDasharray="4 18" />
      </g>
      <g transform="translate(660 190)">
        <rect width="190" height="330" rx="30" fill={plum} />
        <rect x="12" y="16" width="166" height="298" rx="18" fill={cream} />
        <g style={from(0.35)}>
          <path d="M95 92C75 62 30 78 48 114L95 150L142 114C160 78 115 62 95 92Z" fill={red} className="throb" />
          <path transform="translate(1 220)" d={heart} fill="none" stroke="#c8332b" strokeWidth="5" strokeLinejoin="round" className="pulse" pathLength="100" />
        </g>
      </g>
      <Label x={500} y={120}>What it was meant for: a daily check at home</Label>
    </g>
  );
}

const bars = [0, 1, 2, 3];

export function Signal() {
  return (
    <g>
      <Floor />
      {/* tower, block and surface, small */}
      <path d="M100 620L124 200L148 620M112 420L140 520M136 420L108 520M118 310L134 400M130 310L114 400" stroke={plum} strokeWidth="7" fill="none" />
      <circle cx="124" cy="196" r="10" fill={red} />
      <rect x="380" y="330" width="96" height="290" fill="#b9625c" />
      <g style={{ opacity: `calc(0.25 + ${run(0.35, 0.5)} * 0.75)` }}>
        <rect x="520" y="170" width="150" height="70" rx="8" fill="#c07a5e" stroke={plum} strokeWidth="7" />
        <path d="M545 170v70M570 170v70M595 170v70M620 170v70M645 170v70M520 205h150" stroke={plum} strokeWidth="2" />
        <path d="M545 240v40M645 240v40" stroke={plum} strokeWidth="7" />
      </g>
      <path d="M124 204L380 392" stroke="#c8332b" strokeWidth="6" strokeDasharray="12 14" />
      <path d="M362 368l36 36m0-36l-36 36" stroke="#c8332b" strokeWidth="8" strokeLinecap="round" />
      <g style={from(0.45)}>
        <path d="M124 200L520 170V240Z" fill={gold} opacity="0.55" />
        <path d="M520 240L740 420L670 240Z" fill={gold} opacity="0.7" />
        <path className="march" d="M124 200L595 205L740 420" fill="none" stroke="#fffdf2" strokeWidth="7" strokeDasharray="6 22" strokeLinecap="round" />
      </g>
      {/* the phone, close up */}
      <g transform="translate(730 250)">
        <rect width="200" height="340" rx="32" fill={plum} />
        <rect x="12" y="18" width="176" height="304" rx="20" fill={cream} />
        <g style={until(0.47)}>
          {bars.map((i) => (
            <rect key={i} x={42 + i * 32} y={170 - i * 26} width="20" height={20 + i * 26} rx="6" fill="#d9cfc4" />
          ))}
          <Label x={100} y={250} size={27} fill="#c8332b">No signal</Label>
        </g>
        <g style={from(0.47)}>
          {bars.map((i) => (
            <rect key={i} x={42 + i * 32} y={170 - i * 26} width="20" height={20 + i * 26} rx="6" fill="#2f8a5a" />
          ))}
          <Label x={100} y={250} size={27} fill="#1f6b43">Connected</Label>
        </g>
      </g>
      <g style={until(0.47)}>
        <Label x={500} y={110}>Surface off: the building wins</Label>
      </g>
      <g style={from(0.47)}>
        <Label x={500} y={110}>Surface on: the signal goes around</Label>
      </g>
    </g>
  );
}

/* Average regret falls for both methods and stays lower for FTRL, as it did in the thesis. The curve shapes are a sketch. */
const curve = (floor: number) => `M0 0C40 ${floor * 0.7} 100 ${floor * 0.92} 340 ${floor}`;

export function Race() {
  const panel = (x: number, name: string, floor: number, color: string, wins: boolean) => (
    <g transform={`translate(${x} 150)`}>
      <rect width="420" height="400" rx="26" fill={plum} />
      <Label x={210} y={58} fill={cream} size={34}>{name}</Label>
      <path d="M40 100V330H390" stroke="#6b5a86" strokeWidth="4" fill="none" />
      <g transform="translate(44 106)">
        <path d={curve(floor)} pathLength="100" fill="none" stroke={color} strokeWidth="8" strokeLinecap="round" style={{ strokeDasharray: 100, strokeDashoffset: `calc(100 - ${run(0.08, 0.72)} * 100)` }} />
      </g>
      <text x="215" y="368" textAnchor="middle" fontSize="23" fill="#c9bedb">time steps</text>
      {wins && (
        <g style={from(0.75)}>
          <circle cx="378" cy="42" r="24" fill={green} />
          <path d="M366 42l9 10l16-20" fill="none" stroke={plum} strokeWidth="6" />
        </g>
      )}
    </g>
  );
  return (
    <g>
      <Label x={500} y={100}>Which method learns better? Lower regret wins.</Label>
      {panel(60, "FTRL", 200, "#ffd27a", true)}
      {panel(520, "FTPL", 150, "#ff8a7a", false)}
      <g style={slide(0, -8, 0.75, 0.9)}>
        <Label x={500} y={606} size={26}>A simulation over 7,000 time steps. Curve shapes are a sketch.</Label>
      </g>
    </g>
  );
}
