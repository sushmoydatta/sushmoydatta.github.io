/* Shared pieces for the flat scenes. Every panel is drawn in a 1000 x 700 box with the floor near y = 620,
   and moves with `--t`, how far the reader is through that scene (0 to 1). */
import type { CSSProperties, ReactNode } from "react";

export const plum = "#2b1a3d";
export const cream = "#fbf0dc";
export const gold = "#fff3c9";
export const red = "#ff5a4f";
export const green = "#7ed6a0";

/* Appears once the reader is `a` of the way through. */
export const from = (a: number): CSSProperties => ({ opacity: `clamp(0, (var(--t) - ${a}) * 9, 1)` });
/* Gone after `a`. */
export const until = (a: number): CSSProperties => ({ opacity: `clamp(0, (${a} - var(--t)) * 9, 1)` });
/* 0 before `a`, 1 after `b`. */
export const run = (a: number, b: number) => `clamp(0, (var(--t) - ${a}) / ${b - a}, 1)`;
export const slide = (dx: number, dy: number, a: number, b: number): CSSProperties => ({
  transform: `translate(calc(${run(a, b)} * ${dx}px), calc(${run(a, b)} * ${dy}px))`,
});

export const Sun = ({ x = 860, y = 60 }) => <circle cx={x} cy={y} r="62" fill={gold} />;

export const Floor = ({ y = 620, fill = "var(--land)" }) => <rect x="-3000" y={y} width="7000" height="3000" fill={fill} />;

export function Label({ x, y, children, size = 28, fill = plum, anchor = "middle" }: { x: number; y: number; children: ReactNode; size?: number; fill?: string; anchor?: "start" | "middle" | "end" }) {
  return (
    <text x={x} y={y} textAnchor={anchor} fontSize={size} fontWeight="700" fill={fill}>
      {children}
    </text>
  );
}

const SKIN = "#a9674a";
const HAIR = "#1c1420";

/* The same head everywhere: swept black hair and glasses, facing left. Centre of the face at 0,0. */
export function Head({ hair = HAIR, skin = SKIN }) {
  return (
    <g>
      <rect x="-7" y="16" width="16" height="22" fill="#8a4f35" />
      <path d="M-21-4Q-23-24 0-25Q23-24 23 0Q23 28 0 28Q-17 28-21 12L-27 10L-21 2Z" fill={skin} />
      <path d="M-24-10C-32-34-12-42 4-38C24-40 34-22 26 6C24 16 20 18 18 14C18 2 16-8 6-14C-4-10-14-10-24-10Z" fill={hair} />
      <circle cx="11" cy="3" r="5" fill="#8a4f35" />
      <g fill="none" stroke="#1a1430" strokeWidth="2.400">
        <rect x="-23" y="-6" width="15" height="11" rx="3" />
        <path d="M-8-2L10 1" />
      </g>
    </g>
  );
}

const limb = (d: string, color: string, width: number) => <path d={d} stroke={color} strokeWidth={width} fill="none" strokeLinecap="round" strokeLinejoin="round" />;

/* Sitting at a desk, facing left. The seat is at 0,0 and the floor 130 below it. */
export function Seated({ shirt = "#f3c6c6", hair = HAIR, typing = true }) {
  return (
    <g>
      {limb("M44 8V130M8 10H78M78 10V-110", "#5a4a70", 14)}
      {limb("M30 0H-46L-52 112", "#2c4368", 30)}
      {limb("M22-4H-66L-78 112", "#3a5684", 30)}
      {limb("M-66 124h-24M-82 124h-24", plum, 15)}
      <path d="M0-112Q26-130 50-112Q62-56 52 6H-2Q-14-56 0-112Z" fill={shirt} />
      <g transform="translate(20 -148)">
        <Head hair={hair} />
      </g>
      <g className={typing ? "typing" : undefined}>
        {limb("M22-94L6-40L-58-52", shirt, 22)}
        <circle cx="-68" cy="-52" r="10" fill={SKIN} />
      </g>
    </g>
  );
}

/* Standing, facing left, feet at 0,0. With `wave`, the near arm is raised and waving. */
export function Standing({ wave = false }) {
  return (
    <g>
      {limb("M10-92L18-6", "#2c4368", 24)}
      {limb("M-12-92L-18-6", "#3a5684", 24)}
      {limb("M20-2h-18M-18-2h-18", plum, 13)}
      <path d="M-30-198Q-4-216 24-200Q34-146 28-86H-28Q-34-146-30-198Z" fill="#f3c6c6" />
      <g transform="translate(-4 -242)">
        <Head />
      </g>
      {wave ? (
        <g>
          {limb("M22-184L34-122", "#f3c6c6", 20)}
          <g className="wave">
            {limb("M-26-184L-62-170L-76-226", "#f3c6c6", 20)}
            <circle cx="-77" cy="-238" r="12" fill={SKIN} />
          </g>
        </g>
      ) : (
        <g>
          {limb("M-18-182L-26-122", "#f3c6c6", 20)}
          <circle cx="-27" cy="-112" r="10" fill={SKIN} />
        </g>
      )}
    </g>
  );
}

/* A desk with a screen. The screen's inside is 340 x 220 at 0,0, and `children` are drawn in it. */
export function Screen({ children }: { children: ReactNode }) {
  return (
    <g>
      <rect x="-14" y="-14" width="368" height="248" rx="16" fill={plum} />
      <rect width="340" height="220" rx="6" fill="#17142f" />
      {children}
      <path d="M150 234h40v52h-40z" fill="#5a4a70" />
      <path d="M100 286h140v12H100z" fill="#5a4a70" />
    </g>
  );
}

export const Desk = ({ x = 130, y = 458, w = 600 }) => (
  <g fill="#6d4a3a">
    <rect x={x} y={y} width={w} height="18" rx="6" />
    <path d={`M${x + 30} ${y + 18}h18V620h-18zM${x + w - 48} ${y + 18}h18V620h-18z`} />
  </g>
);
