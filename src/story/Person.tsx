/* One person for the whole campus story: black hair swept to one side, glasses, pink shirt, jeans.
   Drawn facing left, feet at y = 325. The raised forearm is the very drawing the story opens on,
   so zooming out from the watch never swaps one picture for another. */
import { Wrist, WristWaves } from "./Wrist";

const SKIN = "#a9674a";
const SHADE = "#8a4f35";

export const SIZE = 0.62; // the person's size on the campus
export const FORE = 0.085; // the detailed forearm's size on the person
const SHOULDER = [24, 134];
const RAISED = { elbow: [-2, 178], angle: 32 };
const DOWN = { elbow: [30, 184], angle: -74 };
export const ELBOW_IN_WRIST = 480;

const mix = (a: number, b: number, u: number) => a + (b - a) * u;

/* Where the watch is, in campus units, when the person stands at x with the arm raised. */
export const watchAt = (x: number) => {
  const a = (RAISED.angle * Math.PI) / 180;
  const r = ELBOW_IN_WRIST * FORE;
  const p = [RAISED.elbow[0] - r * Math.cos(a), RAISED.elbow[1] - r * Math.sin(a)];
  return { x: x + (p[0] - 20) * SIZE, y: 330 + (p[1] - 325) * SIZE };
};

const leg = (hip: number, a: number) => `M${hip} 232L${hip + a * 12} 276L${hip + a * 24} 318`;
const shoes = (a: number) => `M${34 - a * 24} 325h-18M${12 + a * 24} 325h-18`;

/* Moves the drawing without re-rendering it: `stride` is the leg angle, `lower` 0 (arm raised) to 1 (arm down). */
export function pose(root: Element | null, x: number, stride: number, lower: number) {
  if (!root) return;
  const set = (part: string, name: string, value: string) => root.querySelector(`[data-part="${part}"]`)?.setAttribute(name, value);
  const e = [mix(RAISED.elbow[0], DOWN.elbow[0], lower), mix(RAISED.elbow[1], DOWN.elbow[1], lower)];
  set("hand", "opacity", String(Math.min(1, lower * 1.5)));
  root.setAttribute("transform", `translate(${x} 330) scale(${SIZE}) translate(-20 -325)`);
  set("far", "d", leg(34, -stride));
  set("near", "d", leg(12, stride));
  set("shoes", "d", shoes(stride));
  set("upper", "d", `M${SHOULDER}L${e}`);
  set("fore", "transform", `translate(${e}) rotate(${mix(RAISED.angle, DOWN.angle, lower)}) scale(${FORE}) translate(${-ELBOW_IN_WRIST} 0)`);
}

export function Person() {
  return (
    <g>
      <g strokeLinecap="round" strokeLinejoin="round" fill="none">
        <path data-part="far" stroke="#2c4368" strokeWidth="24" />
        <path data-part="near" stroke="#3a5684" strokeWidth="24" />
        <path data-part="shoes" stroke="#2b1a3d" strokeWidth="13" />
      </g>
      <path d="M-6 128Q20 110 48 126Q58 180 52 240H-4Q-10 180-6 128Z" fill="#f3c6c6" />
      <path d="M30 118Q56 140 52 240H34Q40 170 30 118Z" fill="#e4a9ae" />
      <path d="M10 116L20 132L32 114" fill="none" stroke="#fbe0de" strokeWidth="6" strokeLinejoin="round" />
      <rect x="13" y="96" width="16" height="22" fill={SHADE} />
      <path d="M-1 76Q-3 56 20 55Q43 56 43 80Q43 108 20 108Q3 108-1 92L-7 90L-1 82Z" fill={SKIN} />
      <path d="M-4 70C-12 46 8 38 24 42C44 40 54 58 46 86C44 96 40 98 38 94C38 82 36 72 26 66C16 70 6 70-4 70Z" fill="#1c1420" />
      <path d="M-4 66C4 48 26 46 40 56" fill="none" stroke="#453552" strokeWidth="3" strokeLinecap="round" />
      <circle cx="31" cy="83" r="5" fill={SHADE} />
      <g fill="none" stroke="#1a1430" strokeWidth="2.400">
        <rect x="-3" y="74" width="15" height="11" rx="3" />
        <path d="M12 78L30 81" />
      </g>
      {/* the hand that holds the phone, which comes up once the watch arm is down */}
      <g data-part="hand" opacity="0">
      <path d="M14 142L4 184L-20 164" stroke="#e4a9ae" strokeWidth="18" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <circle cx="-23" cy="161" r="8" fill={SKIN} />
      <g transform="rotate(-18 -28 148)">
        <rect x="-36" y="134" width="16" height="29" rx="3" fill="#1a1430" />
        <rect x="-33.500" y="137" width="11" height="23" rx="1" fill="#cfe8ff" />
      </g>
      </g>
      {/* the arm with the antenna */}
      <path data-part="upper" stroke="#f3c6c6" strokeWidth="19" strokeLinecap="round" fill="none" />
      <g data-part="fore">
        <WristWaves />
        <Wrist />
      </g>
    </g>
  );
}
