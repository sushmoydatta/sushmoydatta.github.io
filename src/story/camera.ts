/* The camera path. The campus scene sits, much smaller, inside the network scene, which is the world.
   The opening close-up is the same campus drawing seen from very near. */
import { watchAt } from "./Person";

export type Placement = { x: number; y: number; s: number };

export const GATE_X = -1300; // the IIUC gate stands this far left of the Dhanbad building
export const AT_GATE = GATE_X + 300; // where the person stands at first
const WATCH = watchAt(AT_GATE);

export const PLACE = {
  campus: { x: -80, y: 12, s: 0.05 } as Placement,
  network: { x: 0, y: 0, s: 1 } as Placement,
};
export type SceneId = keyof typeof PLACE;

export type Look = { sky: string; land: string; ink: string; sun: number; stars: number };
type Stop = { scene: SceneId; x: number; y: number; zoom: number; narrow?: { x?: number; y?: number; zoom?: number }; explode: number; look: Look };

const plum = "#2b1a3d";
const cream = "#fbf0dc";

const look = (sky: string, land: string, ink = plum, sun = 0, stars = 0): Look => ({ sky, land, ink, sun, stars });
const night = look("#1c1942", "#393672", cream, 0, 1);
const gateSide = look("#f0a043", "#d47a7a");

/* Scenes seen through the camera, by scene id. Positions and zoom are in the scene's own units; `narrow` overrides them on phones. */
export const STOPS: Record<string, Stop> = {
  watch: { scene: "campus", x: WATCH.x - 4.5, y: WATCH.y - 0.5, zoom: 15, narrow: { x: WATCH.x, zoom: 17 }, explode: 0, look: look("#f4b942", "#d47a7a") },
  antenna: { scene: "campus", x: GATE_X + 20, y: 50, zoom: 1.15, narrow: { x: GATE_X + 60, y: 90, zoom: 1.02 }, explode: 0, look: gateSide },
  road: { scene: "campus", x: GATE_X + 240, y: 120, zoom: 1.5, narrow: { x: GATE_X + 250, y: 150, zoom: 1.4 }, explode: 0, look: gateSide },
  elements: { scene: "campus", x: -155, y: -10, zoom: 0.85, narrow: { x: -100, y: -10, zoom: 0.76 }, explode: 0, look: look("#ee9b8f", "#d47a7a") },
  next: { scene: "network", x: 0, y: -20, zoom: 1, narrow: { zoom: 0.94 }, explode: 1, look: look("#2b2b66", "#5a5fa5", cream, 0, 0.6) },
  healing: { scene: "network", x: -14, y: -10, zoom: 0.98, explode: 0, look: look("#f4ae92", "#5f9484", plum, 0.45) },
  question: { scene: "network", x: 0, y: -50, zoom: 0.98, narrow: { zoom: 0.92 }, explode: 0, look: look("#a9dce3", "#6fae8c", plum, 1) },
};

/* Flat scenes that the camera dives into. `from` is the point, measured from the middle of the scene before,
   that the new scene grows out of. */
export type Flat = { look: Look; from: [number, number] };
export const FLATS: Record<string, Flat> = {
  top: { look: night, from: [0, 0] },
  design: { look: look("#f4b942", "#d47a7a"), from: [180, 100] },
  wearer: { look: look("#f3c98b", "#d47a7a"), from: [-130, -80] },
  signal: { look: look("#ee9b8f", "#d47a7a"), from: [200, -30] },
  race: { look: look("#c97f9d", "#8a4c7d"), from: [330, 70] },
  night: { look: night, from: [0, -40] },
  control: { look: look("#33265c", "#4a3a78", cream), from: [5, 30] },
  office: { look: look("#a9dce3", "#6fae8c", plum, 1), from: [-200, -120] },
  desk: { look: look("#f7e3bd", "#c98d6a"), from: [-45, 220] },
  rootcause: { look: look("#f4ae92", "#d47a7a"), from: [-100, -60] },
  spectrum: { look: look("#a9dce3", "#6fae8c"), from: [0, -250] },
  outage: { look: look("#ee9b8f", "#d47a7a"), from: [0, 200] },
  workflow: { look: look("#f4b942", "#c98d6a"), from: [40, 80] },
  cost: { look: look("#c97f9d", "#8a4c7d"), from: [-110, -60] },
  end: { look: look("#f4b942", "#6fae8c", plum, 1), from: [0, -100] },
};

export type View = { x: number; y: number; z: number; explode: number; look: Look };

export const blendLooks = (a: Look, b: Look, u: number): Look => ({
  sky: blend(a.sky, b.sky, u),
  land: blend(a.land, b.land, u),
  ink: u < 0.5 ? a.ink : b.ink,
  sun: mix(a.sun, b.sun, u),
  stars: mix(a.stars, b.stars, u),
});

export function viewAt(id: string, narrow: boolean): View {
  const s = STOPS[id];
  const p = PLACE[s.scene];
  const { x, y, zoom } = { ...s, ...(narrow ? s.narrow : null) };
  return { x: p.x + x * p.s, y: p.y + y * p.s, z: zoom / p.s, explode: s.explode, look: s.look };
}

const mix = (a: number, b: number, u: number) => a + (b - a) * u;
const channel = (c: string, i: number) => (c[0] === "#" ? parseInt(c.slice(1 + i * 2, 3 + i * 2), 16) : Number(c.match(/\d+/g)![i]));
const blend = (a: string, b: string, u: number) => `rgb(${[0, 1, 2].map((i) => Math.round(mix(channel(a, i), channel(b, i), u))).join(" ")})`;

/* Zoom changes by a constant ratio per scroll step, and the centre follows so the zoom has one fixed point. */
export function between(a: View, b: View, raw: number): View {
  const u = raw * raw * (3 - 2 * raw);
  const z = a.z * Math.pow(b.z / a.z, u);
  const span = 1 / a.z - 1 / b.z;
  const k = Math.abs(b.z / a.z - 1) < 0.05 ? 1 - u : (1 / z - 1 / b.z) / span;
  // A long pan at a steady zoom feels like a sliding picture, so pull back in the middle of it.
  const travel = Math.hypot(b.x - a.x, b.y - a.y) * Math.min(a.z, b.z);
  const similar = Math.abs(Math.log(b.z / a.z)) < 0.7;
  const dip = similar ? Math.min(0.28, travel / 4000) * Math.sin(Math.PI * u) : 0;
  return {
    x: b.x + (a.x - b.x) * k,
    y: b.y + (a.y - b.y) * k,
    z: z * (1 - dip),
    explode: mix(a.explode, b.explode, u),
    look: blendLooks(a.look, b.look, u),
  };
}
