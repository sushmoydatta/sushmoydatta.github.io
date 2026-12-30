import { useCallback, useMemo, useRef, useState, type PointerEvent } from "react";
import { GATE_X } from "./camera";
import { Gate } from "./Gate";
import { Person, PhoneArm } from "./Person";

/* The reflecting surface. 40 x 25 tiles make exactly 1,000 elements. Each tile's channel to the phone is a
   small random fading model that changes as the phone moves; the strongest 30 are switched on. */
const COLS = 40;
const ROWS = 25;
const ON = 30;
const TILE = 10;
const WALL = { x: -200, y: -420 };
export const PHONE = { min: -130, max: 370 };

const rand = (() => {
  let s = 20250;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
})();
const TILES = Array.from({ length: COLS * ROWS }, (_, i) => ({
  x: WALL.x + (i % COLS) * TILE,
  y: WALL.y + Math.floor(i / COLS) * TILE,
  paths: Array.from({ length: 4 }, () => ({ f: 0.01 + rand() * 0.03, p: rand() * Math.PI * 2 })),
}));

const strongest = (px: number) =>
  TILES.map((t, i) => {
    let re = 0;
    let im = 0;
    for (const { f, p } of t.paths) {
      re += Math.cos(f * px + p);
      im += Math.sin(f * px + p);
    }
    return [re * re + im * im, i];
  })
    .sort((a, b) => b[0] - a[0])
    .slice(0, ON)
    .map(([, i]) => TILES[i]);

const wallPath = TILES.map((t) => `M${t.x + 1} ${t.y + 1}h8v8h-8z`).join("");
const TOWER = { x: -530, y: -300 };
const BLOCK = { x: -335, y: -205, w: 112 };
const arch = (x: number) => `M${x - 24} 330V268Q${x - 24} 236 ${x} 236Q${x + 24} 236 ${x + 24} 268V330Z`;
const BAYS = [-430, -364, -298, -232, -166, 166, 232, 298, 364, 430];

/* The old building of IIT (ISM) Dhanbad, drawn from a photo: maroon arches below, a cream verandah above. */
const Heritage = () => (
  <g>
    <rect x="-470" y="210" width="940" height="120" fill="#8e2f3c" />
    <rect x="-470" y="120" width="940" height="90" fill="#efd3a6" />
    <rect x="-478" y="104" width="956" height="18" fill="#f7e3bd" />
    <rect x="-478" y="204" width="956" height="12" fill="#f7e3bd" />
    {BAYS.map((x) => (
      <g key={x}>
        <path d={arch(x)} fill="#f4b76a" stroke="#efd3a6" strokeWidth="5" />
        <rect x={x - 22} y={136} width="44" height="68" fill="#c98d55" />
        <path d={`M${x - 30} 122V204M${x + 30} 122V204`} stroke="#fbf0dc" strokeWidth="8" />
        <path d={`M${x - 30} 182H${x + 30}M${x - 18} 182V204M${x - 6} 182V204M${x + 6} 182V204M${x + 18} 182V204`} stroke="#5a2533" strokeWidth="2.500" />
      </g>
    ))}
    <rect x="-130" y="96" width="260" height="234" fill="#8e2f3c" />
    <path d="M-92 96V84Q-60 44 0 40Q60 44 92 84V96Z" fill="#efd3a6" />
    <rect x="-140" y="92" width="280" height="14" fill="#f7e3bd" />
    <rect x="-140" y="204" width="280" height="14" fill="#f7e3bd" />
    <text y="82" textAnchor="middle" fontSize="11" fontWeight="800" fill="#6b1f2c">
      INDIAN SCHOOL OF MINES
    </text>
    {[-72, -24, 24, 72].map((x) => (
      <rect key={x} x={x - 17} y="132" width="34" height="72" fill="#f4b76a" stroke="#efd3a6" strokeWidth="5" />
    ))}
    <path d="M-52 330V268Q-50 226 0 224Q50 226 52 268V330Z" fill="#f4b76a" stroke="#efd3a6" strokeWidth="9" />
    <path d={arch(-94) + arch(94)} fill="#f4b76a" stroke="#efd3a6" strokeWidth="5" />
    {/* a palm on the lawn */}
    <path d="M505 330Q492 190 502 40" fill="none" stroke="#6d4a3a" strokeWidth="13" />
    <g fill="none" stroke="#2f6348" strokeWidth="11" strokeLinecap="round">
      <path d="M502 40Q460 8 426 46M502 40Q470-28 434-14M502 40Q506-34 478-52M502 40Q548-22 574-6M502 40Q552 14 570 52M502 40Q520-28 540-40" />
    </g>
  </g>
);

export function Campus({ phone, onPhone }: { phone: number; onPhone: (x: number) => void }) {
  const lit = useMemo(() => strongest(phone), [phone]);
  const tip = { x: phone - 28, y: 148 };
  const g = useRef<SVGGElement>(null);
  const [held, setHeld] = useState(false);
  const move = useCallback(
    (e: PointerEvent) => {
      const m = g.current?.getScreenCTM();
      if (!m) return;
      const x = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse()).x - 20;
      onPhone(Math.round(Math.max(PHONE.min, Math.min(PHONE.max, x))));
    },
    [onPhone],
  );
  // Where the straight line from the tower to the phone runs into the building.
  const hitY = TOWER.y + ((BLOCK.x - TOWER.x) / (tip.x - TOWER.x)) * (tip.y - TOWER.y);

  return (
    <g ref={g}>
      <path d="M-9000 330H9000V9000H-9000Z" fill="var(--land)" />

      {/* IIUC, Chattogram: where the antenna was made */}
      <g className="past" transform={`translate(${GATE_X} 0)`}>
        <Gate />
        <g transform="translate(285 2)">
          <Person />
          <PhoneArm />
          <path d="M18 134Q40 176 14 180L-40 126" stroke="#f3c6c6" strokeWidth="21" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </g>
      </g>

      {/* the road from one city to the next */}
      <g className="past">
      {[-1180, -1010, -860, -700].map((x, i) => (
        <g key={x}>
          <path d={`M${x - 90} 330Q${x} ${190 - (i % 2) * 60} ${x + 90} 330Z`} fill="#b9777f" opacity="0.45" />
          <rect x={x + 40} y={270} width="8" height="60" fill="#4a2a3f" />
          <circle cx={x + 44} cy={250 - (i % 3) * 14} r={30 + (i % 3) * 8} fill="#3f6b52" />
        </g>
      ))}
      </g>

      {/* IIT (ISM), Dhanbad */}
      <Heritage />
      {/* the steel frame that holds the reflecting surface */}
      <path d={`M-160 ${WALL.y + 250}V96M160 ${WALL.y + 250}V96M-60 ${WALL.y + 250}V44M60 ${WALL.y + 250}V44M-160 -90L-60 -160M160 -90L60 -160`} stroke="#5b4a6b" strokeWidth="8" fill="none" />
      <rect x={WALL.x - 10} y={WALL.y - 10} width={COLS * TILE + 20} height={ROWS * TILE + 20} rx="4" fill="#2b1a3d" />
      <path d={wallPath} fill="#c07a5e" />

      {/* the base station */}
      <g stroke="#3b2a52" fill="none" strokeLinecap="round">
        <path d={`M${TOWER.x - 44} 330L${TOWER.x - 9} ${TOWER.y}M${TOWER.x + 44} 330L${TOWER.x + 9} ${TOWER.y}M${TOWER.x} ${TOWER.y}v-30`} strokeWidth="6" />
        <path d={Array.from({ length: 9 }, (_, i) => { const y = 330 - i * 68; const w = 44 - i * 3.9; const v = w - 3.9; return `M${TOWER.x - w} ${y}L${TOWER.x + v} ${y - 68}M${TOWER.x + w} ${y}L${TOWER.x - v} ${y - 68}`; }).join("")} strokeWidth="2.500" />
      </g>
      {[-20, 12].map((x) => (
        <rect key={x} x={TOWER.x + x} y={TOWER.y - 14} width="9" height="46" rx="3" fill="#fbf0dc" stroke="#3b2a52" strokeWidth="2.500" />
      ))}
      <circle cx={TOWER.x} cy={TOWER.y - 34} r="6" fill="#ff5a4f" />

      {/* the building in the way */}
      <rect x={BLOCK.x} y={BLOCK.y} width={BLOCK.w} height={330 - BLOCK.y} fill="#b9625c" />
      <rect x={BLOCK.x - 6} y={BLOCK.y} width={BLOCK.w + 12} height="14" fill="#f7e3bd" />
      {Array.from({ length: 12 }, (_, i) => (
        <rect key={i} x={BLOCK.x + 20 + (i % 2) * 48} y={BLOCK.y + 40 + Math.floor(i / 2) * 76} width="26" height="44" fill="#5a2533" />
      ))}

      {/* the signal: tower to the 30 elements that are on, then to the phone */}
      <g className="beam" fill="none" stroke="#fff3c9">
        <path d={lit.map((t) => `M${TOWER.x} ${TOWER.y}L${t.x + 5} ${t.y + 5}`).join("")} strokeWidth="1.300" strokeOpacity="0.6" />
        <path d={lit.map((t) => `M${t.x + 5} ${t.y + 5}L${tip.x} ${tip.y}`).join("")} strokeWidth="1.600" strokeOpacity="0.85" />
      </g>
      <path d={lit.map((t) => `M${t.x} ${t.y}h10v10h-10z`).join("")} fill="#fff3c9" />
      <g stroke="#ff5a4f" strokeWidth="4" fill="none" strokeLinecap="round">
        <path d={`M${TOWER.x} ${TOWER.y}L${BLOCK.x} ${hitY}`} strokeDasharray="9 9" />
        <path d={`M${BLOCK.x - 10} ${hitY - 10}l20 20m0-20l-20 20`} />
      </g>
      <g className="labels" fontSize="19" fontWeight="700" fill="#2b1a3d" stroke="#fbf0dc" strokeWidth="4" paintOrder="stroke">
        <text x={TOWER.x - 30} y={TOWER.y - 50}>Base station</text>
        <text y={WALL.y - 22} textAnchor="middle">Reflecting surface, 1,000 elements</text>
        <text x={TOWER.x + 34} y={BLOCK.y - 68}>Direct path blocked</text>
        <text x={phone + 10} y={362} textAnchor="middle">Phone</text>
      </g>

      {/* the same person, now with the phone; drag sideways */}
      <g
        className="phone"
        transform={`translate(${phone} 0)`}
        style={{ cursor: held ? "grabbing" : "grab", touchAction: "pan-y" }}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          setHeld(true);
        }}
        onPointerMove={(e) => held && move(e)}
        onPointerUp={() => setHeld(false)}
        onPointerCancel={() => setHeld(false)}
      >
        <rect x="-60" y="40" width="130" height="300" fill="transparent" />
        <Person stride={phone / 17} />
        <PhoneArm />
      </g>
    </g>
  );
}
