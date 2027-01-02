/* Four layers of a mobile network, drawn as sheets that lift apart. `--e` (0 to 1) is how far apart they are
   and `--f` (0 to 1) is how far the example fault has travelled. Both are set by Story.tsx while scrolling. */

const iso = (u: number, v: number) => [270 * u - 100 * v, 96 * v] as const;
const at = (u: number, v: number) => iso(u, v).map((n) => n.toFixed(1)).join(" ");
const sheet = `M${at(-1, -1)}L${at(1, -1)}L${at(1, 1)}L${at(-1, 1)}Z`;

export const TOWERS = [
  { name: "centre", u: 0.02, v: -0.02, near: [1, 2, 3, 4, 5, 6] },
  { name: "north-west", u: -0.6, v: -0.62, near: [0, 2, 4] },
  { name: "north", u: 0.08, v: -0.76, near: [0, 1, 3] },
  { name: "north-east", u: 0.7, v: -0.46, near: [0, 2, 5] },
  { name: "south-west", u: -0.7, v: 0.3, near: [0, 1, 6] },
  { name: "east", u: 0.62, v: 0.44, near: [0, 3, 6] },
  { name: "south", u: -0.06, v: 0.72, near: [0, 4, 5] },
];
const HIT = [0, 5]; // towers that go dark in the example fault

type Kind = "Transport" | "Core" | "Power";
const LAYERS: { name: Kind; drop: number; fill: string; line: string }[] = [
  { name: "Power", drop: 3, fill: "#453264", line: "#ffd27a" },
  { name: "Core", drop: 2, fill: "#8a4c7d", line: "#ffc9de" },
  { name: "Transport", drop: 1, fill: "#d4785f", line: "#ffe6cf" },
];
const LINKS: Record<Kind, [number, number][]> = {
  Power: [[4, 0], [0, 5], [0, 2], [1, 4], [5, 3], [4, 6]],
  Core: [[0, 5], [0, 4], [0, 2]],
  Transport: [[1, 0], [2, 0], [3, 5], [4, 0], [5, 0], [6, 0]],
};
const NODES: Record<Kind, number[]> = { Power: [0, 1, 2, 3, 4, 5, 6], Core: [0, 2, 4, 5], Transport: [0, 1, 2, 3, 4, 5, 6] };
const lift = (drop: number) => ({ transform: `translateY(calc(${drop} * (11px + var(--e) * 150px) - var(--e) * 235px))` });
const after = (n: number) => ({ opacity: `clamp(0, (var(--f) - ${n}) * 12, 1)` }) as React.CSSProperties;

function Layer({ name, drop, fill, line }: (typeof LAYERS)[number]) {
  const path = (list: [number, number][]) => list.map(([a, b]) => `M${at(TOWERS[a].u, TOWERS[a].v)}L${at(TOWERS[b].u, TOWERS[b].v)}`).join("");
  const step = { Power: 0.12, Core: 0.62, Transport: 0.38 }[name];
  const bad = name === "Core" ? [0] : HIT;
  return (
    <g style={lift(drop)}>
      <path d={sheet} fill={fill} />
      <g className="detail">
        <path d={path(LINKS[name])} stroke={line} strokeWidth="3" fill="none" strokeOpacity="0.75" />
        {NODES[name].map((i) => {
          const [x, y] = iso(TOWERS[i].u, TOWERS[i].v);
          return <Node key={i} kind={name} x={x} y={y} fill={line} />;
        })}
        <g style={after(step)}>
          <path d={path([[HIT[0], HIT[1]]])} stroke="#ff5a4f" strokeWidth="6" fill="none" />
          {bad.map((i) => {
            const [x, y] = iso(TOWERS[i].u, TOWERS[i].v);
            return <Node key={i} kind={name} x={x} y={y} fill="#ff5a4f" big />;
          })}
        </g>
        <text x={iso(-0.93, 0.83)[0]} y={iso(0, 0.83)[1]} fill={line} fontSize="25" fontWeight="650">
          {name}
        </text>
      </g>
    </g>
  );
}

function Node({ kind, x, y, fill, big }: { kind: Kind; x: number; y: number; fill: string; big?: boolean }) {
  const s = big ? 1.35 : 1;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} fill={fill}>
      {kind === "Power" && <path d="M4-18L-9 3H-1L-4 17L9-5H1Z" />}
      {kind === "Core" && <path d="M-11-14H11V-5H-11ZM-11-2H11V7H-11Z" />}
      {kind === "Transport" && <ellipse rx="11" ry="6.500" />}
    </g>
  );
}

export type Health = { off: number | null; healed: boolean };

function Tower({ i, dark, onTap }: { i: number; dark: boolean; onTap: (i: number) => void }) {
  const [x, y] = iso(TOWERS[i].u, TOWERS[i].v);
  return (
    <g transform={`translate(${x} ${y})`} onClick={() => onTap(i)} className="tower" data-dark={dark}>
      <rect x="-34" y="-96" width="68" height="116" fill="transparent" />
      <path d="M-13 0L-3-78H3L13 0M-10-22H10M-7-44H7M-10-22L7-44M10-22L-7-44" fill="none" stroke="#2b1a3d" strokeWidth="3.500" strokeLinejoin="round" strokeLinecap="round" />
      <path d="M-13-84H-6V-60H-13ZM6-84H13V-60H6Z" fill="#fbf0dc" stroke="#2b1a3d" strokeWidth="2.500" />
      <circle className="lamp" cy="-90" r="6" />
      {HIT.includes(i) && <circle cy="-90" r="11" fill="#ff5a4f" className="detail" style={after(0.8)} />}
    </g>
  );
}

export function Network({ health, onTap }: { health: Health; onTap: (i: number) => void }) {
  const order = TOWERS.map((_, i) => i).sort((a, b) => TOWERS[a].v - TOWERS[b].v);
  return (
    <g>
      {/* risers that tie each site to the layers below it */}
      <g className="detail" style={{ transform: "translateY(calc(var(--e) * -235px))" }}>
        {TOWERS.map((t, i) => {
          const [x, y] = iso(t.u, t.v);
          return (
            <g key={i} style={{ transform: `translate(${x}px, ${y}px) scaleY(calc(33 + var(--e) * 450))` }}>
              <rect x="-1.500" width="3" height="1" fill="#fbf0dc" opacity="0.35" />
            </g>
          );
        })}
      </g>
      {LAYERS.map((l) => (
        <Layer key={l.name} {...l} />
      ))}
      <g className="detail" style={{ transform: "translateY(calc(var(--e) * -235px))" }}>
        {HIT.map((i) => {
          const [x, y] = iso(TOWERS[i].u, TOWERS[i].v);
          return (
            <g key={i} style={{ ...after(0.2), transform: `translate(${x}px, ${y}px) scaleY(calc(33 + var(--e) * 450))` }}>
              <rect x="-3" width="6" height="1" fill="#ff5a4f" />
            </g>
          );
        })}
      </g>
      <g style={lift(0)}>
        <path d={sheet} fill="var(--land)" />
        <path d={`M${at(-1, 0.1)}C${at(-0.5, 0.45)} ${at(-0.2, 0.1)} ${at(0.15, 0.32)}S${at(0.7, 0.05)} ${at(1, 0.1)}`} fill="none" stroke="#2b1a3d" strokeOpacity="0.16" strokeWidth="13" />
        <g className="domes">
          {TOWERS.map((t, i) => {
            const [x, y] = iso(t.u, t.v);
            const off = health.off === i;
            const helps = health.off !== null && health.healed && TOWERS[health.off].near.includes(i);
            // A helper grows and leans towards the site it is covering for.
            const [ox, oy] = health.off !== null ? iso(TOWERS[health.off].u, TOWERS[health.off].v) : [x, y];
            const lean = helps ? 0.24 : 0;
            return (
              <g key={i} style={{ transform: `translate(${x + (ox - x) * lean}px, ${y + (oy - y) * lean}px) scale(${off ? 0 : helps ? 1.32 : 1})` }}>
                <ellipse rx="92" ry="35" fill="#ffe39a" fillOpacity="0.62" />
              </g>
            );
          })}
        </g>
        <g className="remembered">
          {TOWERS.map((t, i) => {
            const [x, y] = iso(t.u, t.v);
            const d = [[20, 9], [-24, 6], [16, -8], [-22, -7], [25, -6], [-15, 10], [22, 5]][i];
            return <ellipse key={i} cx={x + d[0]} cy={y + d[1]} rx={92 - (i % 3) * 13} ry={35 - (i % 3) * 5} fill="none" stroke="#2b1a3d" strokeWidth="2.500" strokeDasharray="8 7" />;
          })}
        </g>
        {order.map((i) => (
          <Tower key={i} i={i} dark={health.off === i} onTap={onTap} />
        ))}
        <text className="detail" style={{ opacity: "var(--e)" }} x={iso(-0.93, 0.83)[0]} y={iso(0, 0.83)[1]} fill="#fbf0dc" fontSize="25" fontWeight="650">
          Radio
        </text>
      </g>
    </g>
  );
}
