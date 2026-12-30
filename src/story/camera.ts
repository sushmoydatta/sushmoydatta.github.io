/* The camera path. Every scene is drawn in its own units and sits, much smaller, inside the next one:
   the wrist is worn by a person on the campus, and the campus is a spot on the network's top layer.
   The network scene is the world; the others are placed in it. */

export type Placement = { x: number; y: number; s: number };

const CAMPUS_IN_WORLD: Placement = { x: -80, y: 12, s: 0.05 };
export const GATE_X = -1700; // the IIUC gate stands this far left of the Dhanbad building
export const WRIST_IN_CAMPUS: Placement = { x: GATE_X + 215, y: 110, s: 0.09 };

const inside = (outer: Placement, p: Placement): Placement => ({ x: outer.x + p.x * outer.s, y: outer.y + p.y * outer.s, s: outer.s * p.s });

export const PLACE = {
  wrist: inside(CAMPUS_IN_WORLD, WRIST_IN_CAMPUS),
  campus: CAMPUS_IN_WORLD,
  network: { x: 0, y: 0, s: 1 },
};
export type SceneId = keyof typeof PLACE;

export type Look = { sky: string; land: string; ink: string; sun: number; stars: number };
type Stop = { scene: SceneId; x: number; y: number; zoom: number; narrow?: { x?: number; y?: number; zoom?: number }; explode: number; look: Look };

const plum = "#2b1a3d";
const cream = "#fbf0dc";

/* One stop per chapter, by chapter id. Positions and zoom are in the scene's own units; `narrow` overrides them on phones. */
export const STOPS: Record<string, Stop> = {
  top: { scene: "wrist", x: -70, y: -10, zoom: 0.8, narrow: { x: 0, zoom: 0.92 }, explode: 0, look: { sky: "#f4b942", land: "#d47a7a", ink: plum, sun: 0, stars: 0 } },
  antenna: { scene: "campus", x: GATE_X - 30, y: 40, zoom: 1.15, narrow: { x: GATE_X + 200, y: 80, zoom: 1.45 }, explode: 0, look: { sky: "#f0a043", land: "#d47a7a", ink: plum, sun: 0, stars: 0 } },
  elements: { scene: "campus", x: -155, y: -55, zoom: 0.9, narrow: { x: -90, y: -50, zoom: 0.73 }, explode: 0, look: { sky: "#ee9b8f", land: "#d47a7a", ink: plum, sun: 0, stars: 0 } },
  between: { scene: "network", x: -130, y: -10, zoom: 1.7, narrow: { zoom: 1.9 }, explode: 0, look: { sky: "#1c1942", land: "#393672", ink: cream, sun: 0, stars: 1 } },
  next: { scene: "network", x: 0, y: -20, zoom: 1, narrow: { zoom: 0.94 }, explode: 1, look: { sky: "#2b2b66", land: "#5a5fa5", ink: cream, sun: 0, stars: 0.6 } },
  healing: { scene: "network", x: -14, y: -10, zoom: 0.98, narrow: { zoom: 0.98 }, explode: 0, look: { sky: "#f4ae92", land: "#5f9484", ink: plum, sun: 0.45, stars: 0 } },
  question: { scene: "network", x: 0, y: -50, zoom: 0.98, narrow: { zoom: 0.92 }, explode: 0, look: { sky: "#a9dce3", land: "#6fae8c", ink: plum, sun: 1, stars: 0 } },
};

export type View = { x: number; y: number; z: number; explode: number; look: Look };

export function viewAt(id: string, narrow: boolean): View {
  const s = STOPS[id];
  const p = PLACE[s.scene];
  const { x, y, zoom } = { ...s, ...(narrow ? s.narrow : null) };
  return { x: p.x + x * p.s, y: p.y + y * p.s, z: zoom / p.s, explode: s.explode, look: s.look };
}

const mix = (a: number, b: number, u: number) => a + (b - a) * u;
const channel = (hex: string, i: number) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
const blend = (a: string, b: string, u: number) => `rgb(${[0, 1, 2].map((i) => Math.round(mix(channel(a, i), channel(b, i), u))).join(" ")})`;

/* Zoom changes by a constant ratio per scroll step, and the centre follows so the zoom has one fixed point. */
export function between(a: View, b: View, raw: number): View {
  const u = raw * raw * (3 - 2 * raw);
  const z = a.z * Math.pow(b.z / a.z, u);
  const span = 1 / a.z - 1 / b.z;
  const k = Math.abs(b.z / a.z - 1) < 0.05 ? 1 - u : (1 / z - 1 / b.z) / span;
  return {
    x: b.x + (a.x - b.x) * k,
    y: b.y + (a.y - b.y) * k,
    z,
    explode: mix(a.explode, b.explode, u),
    look: {
      sky: blend(a.look.sky, b.look.sky, u),
      land: blend(a.look.land, b.look.land, u),
      ink: u < 0.5 ? a.look.ink : b.look.ink,
      sun: mix(a.look.sun, b.look.sun, u),
      stars: mix(a.look.stars, b.look.stars, u),
    },
  };
}
