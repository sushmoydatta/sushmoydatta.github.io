import { useCallback, useMemo, useRef, useState, type PointerEvent } from "react";

/* The reflecting surface. 40 x 25 tiles make exactly 1,000 elements. Each tile's channel to the phone is a
   small random fading model that changes as the phone moves; the strongest 30 are switched on. */
const COLS = 40;
const ROWS = 25;
const ON = 30;
const TILE = 10;
const WALL = { x: -200, y: -345 };
export const PHONE = { min: -300, max: 90 };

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

export function Campus({ phone, onPhone }: { phone: number; onPhone: (x: number) => void }) {
  const lit = useMemo(() => strongest(phone), [phone]);
  const hand = { x: phone + 36, y: 176 };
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

  return (
    <g ref={g}>
      {/* ground and buildings */}
      <path d="M-9000 330H9000V9000H-9000Z" fill="var(--land)" />
      <path d="M470 330V40H620V130H800V330Z" fill="#c96a78" />
      <path d="M-420 330V150H-300V330ZM310 330V-20H420V330Z" fill="#b25a72" />
      <path d="M-262 330V-390H262V330Z" fill="#6a3560" />
      <path d="M-280-390H280V-372H-280Z" fill="#52264d" />
      <path d="M-46 330V228H46V330Z" fill="#3d1b3f" />
      {[-216, -150, 96, 162].map((x) => (
        <g key={x} fill="#8c5078">
          <rect x={x} y={-52} width="44" height="66" />
          <rect x={x} y={70} width="44" height="66" />
          <rect x={x} y={192} width="44" height="66" />
        </g>
      ))}
      <rect x={WALL.x - 10} y={WALL.y - 10} width={COLS * TILE + 20} height={ROWS * TILE + 20} fill="#3d1b3f" />
      <path d={wallPath} fill="#9b6a92" />

      {/* signal: wrist to the tiles that are on, then to the phone */}
      <g stroke="#ffe39a" fill="none">
        <path d={lit.map((t) => `M215 90L${t.x + 5} ${t.y + 5}`).join("")} strokeWidth="1.2" strokeOpacity="0.5" strokeDasharray="5 6" />
        <path d={lit.map((t) => `M${t.x + 5} ${t.y + 5}L${hand.x - 58} ${hand.y - 26}`).join("")} strokeWidth="1.6" strokeOpacity="0.85" />
      </g>
      <path d={lit.map((t) => `M${t.x} ${t.y}h10v10h-10z`).join("")} fill="#ffe39a" />

      {/* person holding the phone; drag sideways */}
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
        <g strokeLinecap="round" fill="none">
          <path d="M8 236V318M36 236V318" stroke="#26304f" strokeWidth="25" />
          <path d="M8 324H-8M36 324H20" stroke="#1a1430" strokeWidth="13" />
        </g>
        <path d="M-6 130Q22 112 50 130L52 246H-8Z" fill="#f4b942" />
        <path d="M10 146L-2 186L-18 164" stroke="#d99a26" strokeWidth="19" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <circle cx="-20" cy="162" r="9" fill="#a9674a" />
        <rect x="-31" y="137" width="15" height="28" rx="3" fill="#1a1430" transform="rotate(-14 -24 150)" />
        <rect x="-28.500" y="140" width="10" height="21" rx="1" fill="#ffe39a" transform="rotate(-14 -24 150)" />
        <rect x="14" y="96" width="16" height="24" fill="#8a4f35" />
        <ellipse cx="20" cy="82" rx="22" ry="25" fill="#a9674a" />
        <path d="M-4 78C-6 48 20 46 34 54C50 62 48 92 38 104C36 90 34 80 22 76C12 73 4 72-4 78Z" fill="#2b1a3d" />
      </g>

      {/* the person wearing the antenna */}
      <g strokeLinecap="round" fill="none">
        <path d="M310 214V318M338 214V318" stroke="#2b1a3d" strokeWidth="27" />
        <path d="M308 325H292M338 325H322" stroke="#1a1030" strokeWidth="14" />
      </g>
      <path d="M292 66Q324 46 354 66L356 226H292Z" fill="#1f6b73" />
      <rect x="314" y="28" width="17" height="28" fill="#8a4f35" />
      <ellipse cx="318" cy="10" rx="24" ry="28" fill="#a9674a" />
      <path d="M292 4C288-30 318-34 334-24C352-14 350 16 340 32C338 16 334 4 322 0C312-3 302-2 292 4Z" fill="#2b1a3d" />
      <path d="M322 78L290 124" stroke="#2a828a" strokeWidth="27" strokeLinecap="round" />
    </g>
  );
}
