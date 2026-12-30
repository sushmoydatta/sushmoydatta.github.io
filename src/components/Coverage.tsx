import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { MAP_COLOURS, useCalm, useSettings } from "../settings";
import { MAX_SITES, NOISE_SIZE, Network, RADIO, makeNoise } from "../lib/radio";

/* Draws the hero network as a signal map and runs the outage and repair.
   It only redraws while something changes, so an idle page costs nothing. */

const f = (n: number) => n.toFixed(4);
const FRAG = `
precision highp float;
uniform vec2 uRes; uniform float uScale; uniform int uCount; uniform float uHole;
uniform vec4 uSite[${MAX_SITES}]; uniform vec4 uState[${MAX_SITES}]; uniform float uOn[${MAX_SITES}];
uniform sampler2D uNoise; uniform vec3 uBase, uMid, uHigh, uFault;
void main(){
  vec2 px = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  vec2 p = px / uScale;
  float s = -99.0;
  for (int i = 0; i < ${MAX_SITES}; i++) {
    if (i >= uCount) break;
    vec4 a = uSite[i]; vec4 st = uState[i];
    vec2 d = p - a.xy;
    float loss = ${f(RADIO.slope / Math.LN10)} * log(max(length(d), ${f(RADIO.near)}) / ${f(RADIO.edge)});
    float n = (texture2D(uNoise, p * ${f(RADIO.noiseScale)} + a.zw).r - 0.5) * ${f(2 * RADIO.shadow)};
    float ang = atan(d.y, d.x) - st.x;
    float g = -99.0;
    for (int q = 0; q < 3; q++) {
      float e = ang - float(q) * 2.0943951;
      e -= 6.2831853 * floor(e / 6.2831853 + 0.5);
      float b = q == 0 ? st.y : (q == 1 ? st.z : st.w);
      g = max(g, b - min(9.4 * e * e, 20.0));
    }
    s = max(s, n - loss + g - (1.0 - uOn[i]) * ${f(RADIO.offDrop)});
  }
  float t = clamp((s + 6.0) / 44.0, 0.0, 1.0);
  // Broad flat bands with a slight slope inside each, like a planning tool's signal plot.
  float lv = t * 9.0;
  float band = (floor(lv) + 0.35 * fract(lv)) / 9.0;
  vec3 col = mix(uBase, uMid, smoothstep(0.0, 0.5, band));
  col = mix(col, uHigh, smoothstep(0.42, 1.0, band));
  float hole = smoothstep(0.4, -0.8, s);
  float hatch = smoothstep(0.55, 0.75, abs(fract((px.x + px.y) / (uScale * 0.036)) - 0.5) * 2.0);
  col = mix(col, mix(uBase, uFault, 0.16 + 0.5 * hatch), hole * uHole);
  gl_FragColor = vec4(col, 1.0);
}`;
const VERT = `attribute vec2 a; void main(){ gl_Position = vec4(a, 0.0, 1.0); }`;

type Gl = { gl: WebGLRenderingContext; u: (n: string) => WebGLUniformLocation | null };

function start(canvas: HTMLCanvasElement, noise: Uint8Array): Gl | null {
  const gl = canvas.getContext("webgl", { antialias: false, alpha: false, powerPreference: "low-power" });
  if (!gl) return null;
  const prog = gl.createProgram()!;
  for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
    const sh = gl.createShader(type)!;
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    gl.attachShader(prog, sh);
  }
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, "a");
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, NOISE_SIZE, NOISE_SIZE, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, noise);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  const cache = new Map<string, WebGLUniformLocation | null>();
  return { gl, u: (n) => (cache.has(n) ? cache.get(n)! : (cache.set(n, gl.getUniformLocation(prog, n)), cache.get(n)!)) };
}

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number];

export type Phase = "idle" | "down" | "repairing" | "repaired";
export type NetworkView = {
  ready: boolean;
  phase: Phase;
  sites: number;
  off: number;
  coverage: number;
  low: number; // coverage straight after the last outage
  raised: number;
  failOne: () => void;
  restore: () => void;
};

type Mark = { x: number; y: number; az: number; on: boolean };

export function useNetwork(host: RefObject<HTMLElement | null>, canvas: RefObject<HTMLCanvasElement | null>) {
  const { theme } = useSettings();
  const calm = useCalm();
  const calmRef = useRef(calm);
  calmRef.current = calm;
  const themeRef = useRef(theme);
  themeRef.current = theme;

  const [marks, setMarks] = useState<{ spacing: number; list: Mark[] }>({ spacing: 1, list: [] });
  const [hover, setHover] = useState(-1);
  const [view, setView] = useState<Omit<NetworkView, "failOne" | "restore">>({ ready: false, phase: "idle", sites: 0, off: 0, coverage: 0, low: 0, raised: 0 });
  const api = useRef<{ toggle: (id: number) => void; failOne: () => void; restore: () => void; paint: () => void } | null>(null);

  useEffect(() => {
    const el = host.current;
    const cv = canvas.current;
    if (!el || !cv) return;
    const noise = makeNoise();
    let g = start(cv, noise);
    if (!g) return;

    let net: Network;
    let on = new Float32Array(0); // drawn state, eased towards the network's real state
    let boost = new Float32Array(0);
    let hole = 0;
    let raf = 0;
    let last = 0;
    let low = 0;
    const timers = new Set<number>();
    const later = (fn: () => void, ms: number) => {
      const t = window.setTimeout(() => (timers.delete(t), fn()), ms);
      timers.add(t);
    };
    const stopTimers = () => {
      timers.forEach(clearTimeout);
      timers.clear();
    };

    const draw = () => {
      if (!g) return;
      const { gl, u } = g;
      const n = net.sites.length;
      const site = new Float32Array(MAX_SITES * 4);
      const state = new Float32Array(MAX_SITES * 4);
      net.sites.forEach((s, i) => {
        site.set([s.x, s.y, s.ox, s.oy], i * 4);
        state.set([s.az, boost[i * 3], boost[i * 3 + 1], boost[i * 3 + 2]], i * 4);
      });
      const c = MAP_COLOURS[themeRef.current];
      gl.viewport(0, 0, cv.width, cv.height);
      gl.uniform2f(u("uRes"), cv.width, cv.height);
      gl.uniform1f(u("uScale"), net.spacing * (cv.width / cv.clientWidth));
      gl.uniform1i(u("uCount"), n);
      gl.uniform1f(u("uHole"), 0.3 + 0.7 * hole);
      gl.uniform4fv(u("uSite"), site);
      gl.uniform4fv(u("uState"), state);
      gl.uniform1fv(u("uOn"), on);
      gl.uniform3fv(u("uBase"), rgb(c.base));
      gl.uniform3fv(u("uMid"), rgb(c.mid));
      gl.uniform3fv(u("uHigh"), rgb(c.high));
      gl.uniform3fv(u("uFault"), rgb(c.fault));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const frame = (now: number) => {
      const k = calmRef.current ? 1 : 1 - Math.exp(-Math.min(now - last, 60) / 130);
      last = now;
      let moving = false;
      const ease = (from: number, to: number) => {
        if (Math.abs(to - from) < 0.004) return to;
        moving = true;
        return from + (to - from) * k;
      };
      net.sites.forEach((s, i) => (on[i] = ease(on[i], s.on ? 1 : 0)));
      for (let i = 0; i < boost.length; i++) boost[i] = ease(boost[i], net.boost[i]);
      hole = ease(hole, net.sites.some((s) => !s.on) ? 1 : 0);
      draw();
      raf = moving ? requestAnimationFrame(frame) : 0;
    };
    const wake = () => {
      if (raf) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };

    const publish = (phase: Phase) => {
      const off = net.sites.filter((s) => !s.on).length;
      const coverage = net.coverage();
      if (phase === "down") low = coverage;
      setMarks({ spacing: net.spacing, list: net.sites.map(({ x, y, az, on }) => ({ x, y, az, on })) });
      setView({ ready: true, phase, sites: net.sites.length, off, coverage, low, raised: net.raisedSectors() });
      wake();
    };

    const repair = () => {
      if (calmRef.current) {
        while (net.repairStep());
        publish("repaired");
      } else if (net.repairStep()) {
        publish("repairing");
        later(repair, 170);
      } else publish("repaired");
    };

    const settle = () => {
      stopTimers();
      if (net.sites.every((s) => s.on)) {
        net.boost.fill(0);
        publish("idle");
        return;
      }
      publish("down");
      later(repair, calmRef.current ? 0 : 1100);
    };

    const toggle = (id: number) => {
      const s = net.sites[id];
      if (!s) return;
      s.on = !s.on;
      if (s.on) net.boost.fill(0);
      settle();
    };
    // The button picks a working site in the open part of the map, clear of the text.
    const failOne = () => {
      const w = el.clientWidth / net.spacing;
      const h = el.clientHeight / net.spacing;
      const wide = el.clientWidth >= 1024;
      const inView = (x: number, y: number) => (wide ? x > w * 0.52 && x < w * 0.95 && y > 0.6 && y < h * 0.74 : x > 0.2 && x < w - 0.2 && y > 0.5 && y < h * 0.42);
      const open = net.sites.map((s, i) => ({ s, i })).filter(({ s }) => s.on && inView(s.x, s.y));
      const pool = open.length ? open : net.sites.map((s, i) => ({ s, i })).filter(({ s }) => s.on);
      // Prefer the site whose loss hurts most, so each press shows something.
      let worst = -1;
      let least = Infinity;
      for (const { s, i } of pool) {
        s.on = false;
        const c = net.coverage();
        s.on = true;
        if (c < least) [least, worst] = [c, i];
      }
      if (worst >= 0) toggle(worst);
    };
    const restore = () => {
      net.sites.forEach((s) => (s.on = true));
      settle();
    };

    let width = 0;
    let height = 0;
    const layout = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (!w || !h || (w === width && cv.height === Math.round(h * Math.min(window.devicePixelRatio || 1, 1.5)))) return;
      // The panel text can wrap to another line and change the height a little.
      // Then only the canvas is resized, so a running repair is not lost.
      const small = w === width && Math.abs(h - height) < 120;
      width = w;
      if (!small) height = h;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      if (small) {
        draw(); // resizing clears the canvas
        return;
      }
      stopTimers();
      net = new Network(w, h, noise);
      on = new Float32Array(net.sites.length).fill(1);
      boost = new Float32Array(net.sites.length * 3);
      hole = 0;
      draw();
      publish("idle");
    };
    const ro = new ResizeObserver(layout);
    ro.observe(el);
    layout();
    api.current = { toggle, failOne, restore, paint: wake };

    // One outage on arrival shows what the map does. After that it waits for the visitor.
    if (!calmRef.current) later(() => net.sites.every((s) => s.on) && failOne(), 1500);

    const at = (e: MouseEvent) => {
      if ((e.target as Element).closest("a,button")) return -1;
      const b = el.getBoundingClientRect();
      return net.nearest(e.clientX - b.left, e.clientY - b.top, 0.34);
    };
    const onMove = (e: MouseEvent) => setHover(at(e));
    const onLeave = () => setHover(-1);
    const onClick = (e: MouseEvent) => {
      if (window.getSelection()?.toString()) return;
      const id = at(e);
      if (id >= 0) toggle(id);
    };
    const onLost = (e: Event) => (e.preventDefault(), (g = null));
    const onBack = () => ((g = start(cv, noise)), wake());
    el.addEventListener("mousemove", onMove);
    el.addEventListener("mouseleave", onLeave);
    el.addEventListener("click", onClick);
    cv.addEventListener("webglcontextlost", onLost);
    cv.addEventListener("webglcontextrestored", onBack);
    return () => {
      stopTimers();
      cancelAnimationFrame(raf);
      ro.disconnect();
      api.current = null;
      el.removeEventListener("mousemove", onMove);
      el.removeEventListener("mouseleave", onLeave);
      el.removeEventListener("click", onClick);
      cv.removeEventListener("webglcontextlost", onLost);
      cv.removeEventListener("webglcontextrestored", onBack);
    };
  }, [host, canvas]);

  useEffect(() => api.current?.paint(), [theme]);

  const failOne = useCallback(() => api.current?.failOne(), []);
  const restore = useCallback(() => api.current?.restore(), []);
  return { view: { ...view, failOne, restore } as NetworkView, marks, hover };
}

/* Site symbols: a mast with three sector arms, or a cross when the site is off. */
export function SiteMarks({ marks, hover }: { marks: { spacing: number; list: Mark[] }; hover: number }) {
  return (
    <svg aria-hidden className="pointer-events-none absolute inset-0 h-full w-full overflow-hidden">
      {marks.list.map((m, i) => (
        <g key={i} transform={`translate(${m.x * marks.spacing} ${m.y * marks.spacing})`}>
          {i === hover && <circle r="19" fill="none" stroke="var(--color-ink)" strokeWidth="1.5" />}
          {m.on ? (
            <>
              {[0, 1, 2].map((q) => {
                const a = m.az + (q * 2 * Math.PI) / 3;
                return <line key={q} x2={Math.cos(a) * 10} y2={Math.sin(a) * 10} stroke="var(--color-on-accent)" strokeWidth="1.5" />;
              })}
              <circle r="2.6" fill="var(--color-on-accent)" />
            </>
          ) : (
            <path d="M-7-7 7 7M7-7-7 7" stroke="var(--color-fault)" strokeWidth="3" strokeLinecap="round" />
          )}
        </g>
      ))}
    </svg>
  );
}
