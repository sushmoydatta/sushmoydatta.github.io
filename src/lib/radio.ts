/* A small radio network for the hero map.
   Sites sit on a jittered hexagonal grid, each with three sectors. Signal is distance loss,
   plus an antenna pattern, plus slow-varying shadowing. The shader in Coverage.tsx uses the
   same formula, so the picture and the coverage figure agree.
   Distances are in site spacings and signal is in dB above the coverage threshold. */

export const MAX_SITES = 48;
export const NOISE_SIZE = 64;
export const RADIO = { edge: 0.76, slope: 35, near: 0.05, shadow: 13, noiseScale: 0.31, offDrop: 60, step: 2, maxBoost: 12 };

export type Site = { x: number; y: number; az: number; ox: number; oy: number; on: boolean };

function seeded(seed: number) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

/* Tileable smooth noise as bytes: also uploaded to the shader as a texture. */
export function makeNoise(): Uint8Array {
  const n = NOISE_SIZE;
  const rnd = seeded(4711);
  const octave = (cells: number) => {
    const g = Array.from({ length: cells * cells }, () => rnd());
    const ease = (t: number) => t * t * (3 - 2 * t);
    return (px: number, py: number) => {
      const x = (px / n) * cells;
      const y = (py / n) * cells;
      const x0 = Math.floor(x);
      const y0 = Math.floor(y);
      const at = (i: number, j: number) => g[(j % cells) * cells + (i % cells)];
      const u = ease(x - x0);
      const v = ease(y - y0);
      const top = at(x0, y0) * (1 - u) + at(x0 + 1, y0) * u;
      const low = at(x0, y0 + 1) * (1 - u) + at(x0 + 1, y0 + 1) * u;
      return top * (1 - v) + low * v;
    };
  };
  const a = octave(8);
  const b = octave(16);
  const out = new Uint8Array(n * n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) out[y * n + x] = Math.round(255 * (a(x, y) * 0.68 + b(x, y) * 0.32));
  return out;
}

function sampleNoise(noise: Uint8Array, u: number, v: number) {
  const n = NOISE_SIZE;
  const x = u * n - 0.5;
  const y = v * n - 0.5;
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;
  const at = (i: number, j: number) => noise[(((j % n) + n) % n) * n + (((i % n) + n) % n)] / 255;
  return (at(x0, y0) * (1 - fx) + at(x0 + 1, y0) * fx) * (1 - fy) + (at(x0, y0 + 1) * (1 - fx) + at(x0 + 1, y0 + 1) * fx) * fy;
}

export class Network {
  sites: Site[] = [];
  boost: Float32Array; // dB added per sector, three per site
  spacing: number; // px between sites
  private noise: Uint8Array;
  private points = 0;
  private base: Float32Array[] = []; // per sector: signal at every grid point with no boost

  constructor(width: number, height: number, noise: Uint8Array) {
    this.noise = noise;
    let spacing = Math.max(158, Math.min(270, width * 0.172));
    do {
      this.sites = Network.place(width / spacing, height / spacing);
      if (this.sites.length > MAX_SITES) spacing *= 1.06;
      else break;
    } while (true);
    this.spacing = spacing;
    this.boost = new Float32Array(this.sites.length * 3);
    this.measure(width / spacing, height / spacing);
  }

  private static place(w: number, h: number) {
    const rnd = seeded(90125);
    const sites: Site[] = [];
    const dy = 0.866;
    for (let r = 0; r * dy < h + 0.75; r++)
      for (let c = 0; c < w + 1; c++) {
        const jx = (rnd() - 0.5) * 0.36;
        const jy = (rnd() - 0.5) * 0.36;
        const az = rnd() * 2.094;
        const ox = rnd();
        const oy = rnd();
        const x = c + (r % 2 ? 0.5 : 0) - 0.12 + jx;
        const y = r * dy + 0.1 + jy;
        if (x < w + 0.5 && y < h + 0.5) sites.push({ x, y, az, ox, oy, on: true });
      }
    return sites;
  }

  private measure(w: number, h: number) {
    const step = 0.11;
    const nx = Math.ceil(w / step);
    const ny = Math.ceil(h / step);
    this.points = nx * ny;
    this.base = this.sites.flatMap(() => [0, 1, 2].map(() => new Float32Array(this.points)));
    const { edge, slope, near, shadow, noiseScale } = RADIO;
    this.sites.forEach((s, i) => {
      for (let j = 0; j < ny; j++)
        for (let k = 0; k < nx; k++) {
          const px = (k + 0.5) * step;
          const py = (j + 0.5) * step;
          const dx = px - s.x;
          const dy = py - s.y;
          const loss = slope * Math.log10(Math.max(Math.hypot(dx, dy), near) / edge);
          const n = (sampleNoise(this.noise, px * noiseScale + s.ox, py * noiseScale + s.oy) - 0.5) * 2 * shadow;
          const angle = Math.atan2(dy, dx);
          for (let q = 0; q < 3; q++) {
            let d = angle - s.az - q * 2.0943951;
            d -= 6.2831853 * Math.round(d / 6.2831853);
            this.base[i * 3 + q][j * nx + k] = n - loss - Math.min(9.4 * d * d, 20);
          }
        }
    });
  }

  private best(): Float32Array {
    const out = new Float32Array(this.points).fill(-999);
    this.base.forEach((b, s) => {
      if (!this.sites[Math.floor(s / 3)].on) return;
      const add = this.boost[s];
      for (let p = 0; p < this.points; p++) if (b[p] + add > out[p]) out[p] = b[p] + add;
    });
    return out;
  }

  /* Share of the visible area above the threshold, 0 to 100. */
  coverage() {
    const best = this.best();
    let n = 0;
    for (const v of best) if (v >= 0) n++;
    return (100 * n) / this.points;
  }

  /* One repair step: raise the single neighbouring sector that wins back the most area.
     Returns false when no sector is worth raising any more. */
  repairStep(): boolean {
    const off = this.sites.filter((s) => !s.on);
    if (!off.length) return false;
    const best = this.best();
    let pick = -1;
    let gain = this.points * 0.0006;
    this.sites.forEach((s, i) => {
      if (!s.on || !off.some((o) => Math.hypot(o.x - s.x, o.y - s.y) < 1.75)) return;
      for (let q = 0; q < 3; q++) {
        const id = i * 3 + q;
        const room = RADIO.maxBoost - this.boost[id];
        // Look a little further than one step, so a wide gap still pulls neighbours in.
        for (let up = RADIO.step; up <= Math.min(room, 6); up += RADIO.step) {
          const b = this.base[id];
          const add = this.boost[id] + up;
          let won = 0;
          for (let p = 0; p < this.points; p++) if (best[p] < 0 && b[p] + add >= 0) won++;
          const per = (won * RADIO.step) / up;
          if (per > gain) {
            gain = per;
            pick = id;
          }
        }
      }
    });
    if (pick < 0) return false;
    this.boost[pick] += RADIO.step;
    return true;
  }

  raisedSectors() {
    return this.boost.reduce((n, b) => n + (b > 0 ? 1 : 0), 0);
  }

  nearest(px: number, py: number, reach = 0.5) {
    const x = px / this.spacing;
    const y = py / this.spacing;
    let id = -1;
    let d = reach;
    this.sites.forEach((s, i) => {
      const e = Math.hypot(s.x - x, s.y - y);
      if (e < d) [d, id] = [e, i];
    });
    return id;
  }
}
