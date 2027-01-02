/* The current work, on made-up maps: power cuts and generators, field tasks, and cost. */
import { Floor, Head, Label, Standing, Sun, cream, from, gold, green, plum, red, run, slide, until } from "./kit";

const Sheet = () => (
  <g>
    <path d="M60 210L420 80L940 190L900 560L460 650L90 500Z" fill="var(--land)" />
    <path d="M90 430Q260 330 420 420T760 350T920 380" fill="none" stroke={plum} strokeOpacity="0.16" strokeWidth="24" />
  </g>
);

const Mast = ({ x, y, dark }: { x: number; y: number; dark?: [number, number] }) => (
  <g transform={`translate(${x} ${y})`}>
    <ellipse rx="86" ry="32" fill="#ffe39a" opacity="0.6" />
    <path d="M-18 0L0-104L18 0M-12-36H12M-7-70H7" fill="none" stroke={plum} strokeWidth="6" strokeLinejoin="round" />
    <circle cy="-112" r="11" fill="#ffe39a" stroke={plum} strokeWidth="4" />
    {dark && (
      <g style={from(dark[0])}>
        <g style={until(dark[1])}>
          <ellipse rx="92" ry="35" fill="#4a3a63" />
          <path d="M-18 0L0-104L18 0" fill="none" stroke={plum} strokeWidth="6" />
          <circle cy="-112" r="11" fill={red} />
        </g>
      </g>
    )}
  </g>
);

const Generator = () => (
  <g>
    <rect x="-52" y="-34" width="70" height="42" rx="6" fill="#f0a043" stroke={plum} strokeWidth="4" />
    <path d="M22-24h22l14 18v14H22z" fill={cream} stroke={plum} strokeWidth="4" />
    <circle cx="-32" cy="12" r="11" fill={plum} />
    <circle cx="38" cy="12" r="11" fill={plum} />
    <path d="M-22-26l-8 14h10l-6 14" fill="none" stroke={plum} strokeWidth="4" />
  </g>
);

export function Outage() {
  return (
    <g>
      <Sheet />
      <Mast x={250} y={330} dark={[0.15, 0.58]} />
      <Mast x={540} y={250} />
      <Mast x={760} y={430} dark={[0.2, 0.8]} />
      <g style={from(0.3)}>
        <g style={slide(-250, -108, 0.32, 0.55)}>
          <g transform="translate(550 478)">
            <Generator />
          </g>
        </g>
        <g style={slide(-92, -10, 0.5, 0.76)}>
          <g transform="translate(900 470)">
            <Generator />
          </g>
        </g>
      </g>
      <g style={until(0.6)}>
        <Label x={500} y={70}>A power cut takes sites off air</Label>
      </g>
      <g style={from(0.6)}>
        <Label x={500} y={70}>Generators bring them back. For how long?</Label>
      </g>
    </g>
  );
}

const Team = ({ color }: { color: string }) => (
  <g>
    <circle r="27" fill={color} stroke={plum} strokeWidth="5" />
    <g transform="scale(0.5)">
      <Head />
    </g>
  </g>
);

export function Workflow() {
  return (
    <g>
      <Sheet />
      {[[330, 300], [450, 330], [720, 260], [620, 500], [230, 470]].map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y})`} style={from(0.04 * i)}>
          <path d="M0 0C-14-22-26-34-26-50a26 26 0 0 1 52 0c0 16-12 28-26 50z" fill={i < 2 ? "#c8332b" : gold} stroke={plum} strokeWidth="4" />
          <circle cy="-50" r="9" fill={plum} />
        </g>
      ))}
      <g style={slide(180, -110, 0.15, 0.55)}>
        <g transform="translate(140 400)">
          <Team color="#9fc7b5" />
        </g>
      </g>
      <g style={slide(-370, 80, 0.15, 0.55)}>
        <g transform="translate(830 230)">
          <Team color="#f3c6c6" />
        </g>
      </g>
      <g style={from(0.58)}>
        <ellipse className="ring" cx="390" cy="290" rx="130" ry="92" fill="none" stroke="#c8332b" strokeWidth="6" />
        <Label x={500} y={70}>Two teams, overlapping tasks</Label>
        <Label x={720} y={340} size={25}>Who is needed here?</Label>
      </g>
      <g style={until(0.58)}>
        <Label x={500} y={70}>Field teams and their tasks</Label>
      </g>
    </g>
  );
}

const Paper = ({ x, y, name, at }: { x: number; y: number; name: string; at: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <g style={from(at)}>
      <path d="M0 0h110l40 40v140H0z" fill={cream} stroke={plum} strokeWidth="5" />
      <path d="M110 0v40h40" fill="none" stroke={plum} strokeWidth="5" />
      <path d="M22 100h106M22 126h106M22 152h70" stroke="#8f86b8" strokeWidth="8" />
      <Label x={62} y={64}>{name}</Label>
    </g>
  </g>
);

export function Cost() {
  return (
    <g>
      <Floor />
      <Paper x={110} y={130} name="PR" at={0.05} />
      <Paper x={410} y={130} name="PO" at={0.15} />
      <Paper x={710} y={130} name="BOQ" at={0.25} />
      <path d="M185 310C190 420 360 420 470 470M485 310V470M785 310C780 420 620 420 500 470" fill="none" stroke={plum} strokeWidth="6" strokeDasharray="100" pathLength="100" style={{ opacity: run(0.32, 0.45) }} />
      <g style={from(0.48)}>
        <rect x="320" y="470" width="330" height="120" rx="20" fill={plum} />
        <Label x={485} y={520} fill={cream} size={30}>One cost figure</Label>
        <Label x={485} y={563} fill={green} size={24}>traced to its source</Label>
      </g>
      <g style={from(0.65)}>
        <circle r="22" fill="#c8332b" style={{ transform: `translate(calc(485px + ${run(0.68, 0.9)} * 300px), calc(470px - ${run(0.68, 0.9)} * 240px))` }} />
      </g>
      <Label x={500} y={70}>Every figure has to lead back somewhere</Label>
    </g>
  );
}

/* The end: a lit network, and a wave. */
export function Ending() {
  const masts = [[130, 560], [320, 500], [690, 490], [880, 570]];
  return (
    <g>
      <Sun x={850} y={70} />
      <Floor y={600} />
      <path d={"M" + masts.map(([x, y]) => `${x} ${y - 112}`).slice(0, 2).join("L") + "M" + masts.map(([x, y]) => `${x} ${y - 112}`).slice(2).join("L")} stroke={plum} strokeWidth="4" strokeDasharray="6 16" className="march" />
      {masts.map(([x, y]) => (
        <g key={x}>
          <Mast x={x} y={y} />
          <circle className="ring" cx={x} cy={y - 112} r="26" fill="none" stroke={plum} strokeWidth="4" />
        </g>
      ))}
      <g transform="translate(510 630) scale(1.5)">
        <Standing wave />
      </g>
    </g>
  );
}
