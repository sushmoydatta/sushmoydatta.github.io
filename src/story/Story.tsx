import { useCallback, useEffect, useRef, useState, type ComponentType, type ReactNode } from "react";
import { chapters, profile, projects, story, type Scene } from "../data";
import { ButtonLink, TextLink } from "../components/ui";
import { AT_GATE, FLATS, PLACE, STOPS, between, viewAt, type Look, type SceneId, type View } from "./camera";
import { pose } from "./Person";
import { Campus, PHONE } from "./Campus";
import { Network, TOWERS, type Health } from "./Network";
import { Design, Race, Signal, Wearer } from "./panels/Thesis";
import { Control, MyDesk, Night, Office, RootCause, Spectrum } from "./panels/Work";
import { Cost, Ending, Outage, Workflow } from "./panels/Now";

/* The opening: the whole network, lit, before the camera dives to where it started. */
const lit: Health = { off: null, healed: false };
const Opening = () => (
  <g>
    {Array.from({ length: 70 }, (_, i) => (
      <circle key={i} cx={-400 + ((i * 619) % 1800)} cy={-220 + ((i * 131) % 600)} r={1.2 + (i % 3) * 0.7} fill="#fbf0dc" />
    ))}
    <g transform="translate(500 380) scale(1.3)">
      <Network health={lit} onTap={() => {}} />
    </g>
  </g>
);

const FLAT_ART: Record<string, ComponentType> = {
  top: Opening,
  design: Design,
  wearer: Wearer,
  signal: Signal,
  race: Race,
  night: Night,
  control: Control,
  office: Office,
  desk: MyDesk,
  rootcause: RootCause,
  spectrum: Spectrum,
  outage: Outage,
  workflow: Workflow,
  cost: Cost,
  end: Ending,
};
/* Screens of scrolling that the move into a scene takes. The long ones are the continuous camera moves. */
const SPAN: Record<string, number> = { watch: 1.5, antenna: 1.5, elements: 1.5 };
const span = (id: string) => SPAN[id] ?? 0.85;
const LONG = new Set(["top", "watch", "road", "elements"]);

const STARS = Array.from({ length: 70 }, (_, i) => ({ x: (i * 61.803) % 100, y: (i * 37.71) % 62, r: 0.8 + ((i * 7) % 5) * 0.28 }));
const clamp = (n: number) => Math.max(0, Math.min(1, n));
const smoothstep = (n: number) => n * n * (3 - 2 * n);
const calmQuery = "(prefers-reduced-motion: reduce)";
const demo = (id: string) => projects.find((p) => p.id === id)!.demo!;

/* One fixed picture behind, one tall column of captions in front. Scrolling moves the camera through the picture. */
export function Story() {
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const sheets = useRef<Record<string, HTMLDivElement | null>>({});
  const layers = useRef<Partial<Record<SceneId, SVGGElement | null>>>({});
  const [active, setActive] = useState("top");
  const [phone, setPhone] = useState<number>(PHONE.min);
  const [health, setHealth] = useState<Health>({ off: null, healed: false });

  useEffect(() => {
    const st = stage.current!;
    const parts = [...root.current!.querySelectorAll<HTMLElement>("[data-scene]")];
    const ids = parts.map((p) => p.dataset.scene!);
    const walker = st.querySelector("[data-walker]");
    const calm = window.matchMedia(calmQuery);
    const stacked = window.matchMedia("(max-width: 899px) and (orientation: portrait)");
    // A link to one scene: the sections did not exist yet when the browser looked for it.
    if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: "instant" });
    let raf = 0;
    let smooth = scrollY;
    let last = 0;

    const draw = (now = performance.now()) => {
      raf = 0;
      const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
      last = now;
      smooth = calm.matches || Math.abs(scrollY - smooth) < 0.5 ? scrollY : smooth + (scrollY - smooth) * (1 - Math.exp(-5 * dt));
      const lag = scrollY - smooth; // how far the camera still trails the page
      if (lag) queue();
      const w = st.clientWidth;
      const h = st.clientHeight;
      const narrow = stacked.matches;
      const rect = (n: number) => parts[n].getBoundingClientRect();

      // Which scene is pinned, how far through it we are (t), and how far towards the next one (u).
      let i = 0;
      parts.forEach((_, n) => n > 0 && rect(n).top + lag <= h * span(ids[n]) && (i = n));
      const top = rect(i).top + lag;
      let u = 0;
      if (i > 0 && top > 0) {
        i -= 1;
        u = clamp(1 - top / (h * span(ids[i + 1])));
      }
      if (calm.matches) {
        i = Math.min(parts.length - 1, i + Math.round(u));
        u = 0;
      }
      const through = (n: number) => {
        if (calm.matches) return 1;
        const box = rect(n);
        const out = n + 1 < parts.length ? span(ids[n + 1]) : 1;
        return clamp((h * 0.6 - box.top - lag) / Math.max(1, box.height + h * (0.6 - out)));
      };
      const id = ids[i];
      const next = u > 0 ? ids[i + 1] : undefined;
      const t = through(i);

      // Art keeps to the right of the captions on wide screens, and fills the room above them on phones.
      const room = (n: number) => innerHeight - parts[n].querySelector<HTMLElement>(".caption")!.offsetHeight - 40;
      const free = Math.max(150, next ? room(i) + (room(i + 1) - room(i)) * u : room(i));
      const unit = narrow ? Math.min(w / 760, (free - 56) / 640) : Math.min(h / 860, w / 1420);
      const cx = narrow ? w / 2 : w * 0.655;
      const cy = narrow ? 56 + (free - 56) * 0.5 : h * 0.51;
      const flat = narrow ? Math.min(w / 900, (free - 56) / 640) : Math.min((w * 0.57) / 1000, (h * 0.92) / 700);

      // Between two camera scenes the camera travels. Into or out of a flat scene, the next one opens
      // out of a point in this one, as a widening circle.
      const travel = next && STOPS[id] && STOPS[next];
      const dive = next && !travel ? next : undefined;
      const e = smoothstep(u);
      const anchor = dive ? [cx + (FLATS[dive]?.from[0] ?? 0) * flat, cy + (FLATS[dive]?.from[1] ?? 0) * flat] : [cx, cy];
      const radius = Math.hypot(Math.max(anchor[0], w - anchor[0]), Math.max(anchor[1], h - anchor[1])) * Math.pow(e, 1.5);
      const mid = [anchor[0] + (cx - anchor[0]) * e, anchor[1] + (cy - anchor[1]) * e];
      const leaving = `translate(${anchor[0]} ${anchor[1]}) scale(${1 + 0.45 * e}) translate(${-anchor[0]} ${-anchor[1]})`;
      const arriving = `translate(${mid[0]} ${mid[1]}) scale(${0.55 + 0.45 * e}) translate(${-cx} ${-cy})`;
      const sheet = (key: string, role: "now" | "next" | undefined, colours: Look) => {
        const el = sheets.current[key]!;
        el.style.display = role ? "" : "none";
        if (!role) return;
        el.style.zIndex = role === "next" ? "2" : "1";
        el.style.clipPath = role === "next" ? `circle(${radius}px at ${anchor[0]}px ${anchor[1]}px)` : "";
        el.style.background = colours.sky;
        el.style.setProperty("--land", colours.land);
      };

      // The flat scenes.
      for (const key of Object.keys(FLATS)) {
        const role = key === id ? "now" : key === dive ? "next" : undefined;
        sheet(key, role, FLATS[key].look);
        if (!role) continue;
        const el = sheets.current[key]!;
        el.style.setProperty("--t", through(ids.indexOf(key)).toFixed(3));
        const g = el.querySelector(".flat")!;
        g.setAttribute("transform", dive ? (role === "now" ? leaving : arriving) : "");
        g.firstElementChild!.setAttribute("transform", `translate(${cx} ${cy}) scale(${flat}) translate(-500 -350)`);
      }

      // The camera scenes.
      const seen = STOPS[id] ? id : dive && STOPS[dive] ? dive : undefined;
      let explode = 0;
      let look: Look = (STOPS[id] ?? FLATS[id]).look;
      if (seen) {
        const a = viewAt(seen, narrow);
        const moved: View = travel ? between(a, viewAt(next!, narrow), u) : a;
        // The camera never quite stops: it creeps closer while a scene is being read.
        const v: View = { ...moved, z: moved.z * (calm.matches || seen !== id ? 1 : 1 + 0.05 * t * (1 - u)) };
        explode = v.explode;
        sheet("world", seen === id ? "now" : "next", v.look);
        if (travel) look = v.look;
        const el = sheets.current.world!;
        el.style.setProperty("--stars", String(v.look.stars));
        el.style.setProperty("--sun", String(v.look.sun));
        el.querySelector(".world")!.setAttribute("transform", dive ? (seen === id ? leaving : arriving) : "");
        for (const key of Object.keys(PLACE) as SceneId[]) {
          const p = PLACE[key];
          const s = v.z * p.s * unit;
          const g = layers.current[key]!;
          const shown = key === "campus" ? clamp((s / unit - 0.12) * 5) : clamp((4 - v.z) / 1.8);
          g.style.display = shown > 0.004 ? "" : "none";
          g.style.opacity = String(shown);
          g.setAttribute("transform", `translate(${(cx + (p.x - v.x) * v.z * unit).toFixed(2)} ${(cy + (p.y - v.y) * v.z * unit).toFixed(2)}) scale(${s.toFixed(5)})`);
        }
      } else sheet("world", undefined, look);
      if (dive && u > 0.5) look = (STOPS[dive] ?? FLATS[dive]).look;

      // The walk: wait at the gate, cross to Dhanbad with the camera, then keep walking past the surface.
      const walk = ids.indexOf("elements");
      const gone = i >= walk ? 1 : id === "road" && next ? e : 0;
      const beyond = i > walk ? 1 : i === walk ? clamp(t * 1.15 - 0.1) : 0;
      const there = PHONE.min + (PHONE.max - PHONE.min) * beyond;
      const x = AT_GATE + (there - AT_GATE) * gone;
      const moving = (gone > 0.01 && gone < 0.99) || (beyond > 0.01 && beyond < 0.99);
      pose(walker, x, Math.sin(x / 15) * (moving ? 1 : 0.2), clamp(gone * 4));
      setPhone(Math.round(there / 6) * 6);

      const css = st.style;
      root.current!.style.setProperty("--sky", look.sky);
      root.current!.style.setProperty("--ink", look.ink);
      css.setProperty("--e", explode.toFixed(3));
      css.setProperty("--f", id === "next" ? (calm.matches ? "1" : (t * 1.15 * (1 - clamp(u * 2.5))).toFixed(3)) : "0");
      parts.forEach((p, n) => p.style.setProperty("--show", String(calm.matches ? 1 : n === i ? 1 - clamp(u * 2.6) : n === i + 1 ? clamp((u - 0.62) * 2.7) : 0)));
      setActive(u > 0.5 && next ? next : id);
    };
    const queue = () => (raf ||= requestAnimationFrame(draw));
    draw();
    addEventListener("scroll", queue, { passive: true });
    addEventListener("resize", queue);
    calm.addEventListener("change", queue);
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener("scroll", queue);
      removeEventListener("resize", queue);
      calm.removeEventListener("change", queue);
    };
  }, []);

  // After a tower goes off, leave the gap visible for a moment before the neighbours respond.
  useEffect(() => {
    if (health.off === null || health.healed) return;
    const t = setTimeout(() => setHealth((h) => ({ ...h, healed: true })), 1300);
    return () => clearTimeout(t);
  }, [health]);
  const tap = useCallback((i: number) => setHealth((h) => (h.off === i ? { off: null, healed: false } : { off: i, healed: false })), []);

  const extras: Record<string, ReactNode> = {
    top: (
      <p className="mt-8 flex flex-wrap gap-3">
        <ButtonLink href="#watch" variant="quiet">
          Start the story
        </ButtonLink>
      </p>
    ),
    elements: <p className="mt-5 font-semibold">30 of 1,000 elements on, all the way along.</p>,
    rootcause: (
      <p className="mt-6">
        <ButtonLink href={demo("rca")}>Open the demo</ButtonLink>
      </p>
    ),
    spectrum: (
      <p className="mt-6">
        <ButtonLink href={demo("spectrum")}>Open the demo</ButtonLink>
      </p>
    ),
    outage: (
      <p className="mt-5">
        <TextLink href={demo("powercut")}>Try my Power Cut Planner</TextLink>, a personal project on invented data.
      </p>
    ),
    healing: (
      <div className="mt-6">
        <button type="button" className="btn btn-quiet" onClick={() => (health.off === null ? tap(0) : setHealth({ off: null, healed: false }))}>
          {health.off === null ? "Switch off a tower" : "Switch it back on"}
        </button>
        <p className="mt-3 min-h-[3.2em]" aria-live="polite">
          {health.off === null
            ? "All seven towers are on."
            : health.healed
              ? `The neighbours of the ${TOWERS[health.off].name} tower widened their coverage to fill the gap.`
              : `The ${TOWERS[health.off].name} tower is off. Its area has no signal.`}
        </p>
      </div>
    ),
    end: (
      <>
        <p className="mt-6 break-all text-xl">
          <TextLink href={`mailto:${profile.email}`}>{profile.email}</TextLink>
        </p>
        <p className="mt-5 flex flex-wrap gap-3">
          <ButtonLink href={profile.linkedin}>LinkedIn</ButtonLink>
          <ButtonLink href={profile.github} variant="quiet">
            GitHub
          </ButtonLink>
          <ButtonLink href="#work" variant="quiet">
            My resume
          </ButtonLink>
        </p>
        <p className="mt-5">Based in {profile.location}. M.Tech in Electronics and Communication, IIT (ISM) Dhanbad.</p>
      </>
    ),
  };

  return (
    <div ref={root} className="story" data-active={active}>
      <div className="track">
        <div ref={stage} className="stage">
          <div ref={(e) => void (sheets.current.world = e)} className="sheet">
            <svg role="img" aria-label="An illustration that follows the story, from an antenna on a wrist out to a whole mobile network">
              <g className="stars">
                {STARS.map((s, i) => (
                  <circle key={i} cx={`${s.x}%`} cy={`${s.y}%`} r={s.r} fill="#fbf0dc" />
                ))}
              </g>
              <circle className="sun" cx="78%" cy="0" r="9vmin" fill="#fff3c9" />
              <g className="world">
                <g ref={(e) => void (layers.current.network = e)}>
                  <Network health={health} onTap={tap} />
                </g>
                <g ref={(e) => void (layers.current.campus = e)}>
                  <Campus phone={phone} />
                </g>
              </g>
            </svg>
          </div>
          {Object.entries(FLAT_ART).map(([id, Art]) => (
            <div key={id} ref={(e) => void (sheets.current[id] = e)} className="sheet" style={{ display: "none" }}>
              <svg aria-hidden="true">
                <g className="flat">
                  <g>
                    <Art />
                  </g>
                </g>
              </svg>
            </div>
          ))}
        </div>
      </div>
      <div className="track z-30">
        <a href="#work" className="skip">
          Skip to my work
        </a>
      </div>

      <nav aria-label="Chapters" className="chapters">
        {chapters.map((c) => (
          <a key={c.id} href={`#${c.id}`} aria-current={story.find((s) => s.id === active)?.chapter === c.id ? "step" : undefined}>
            <span>{c.name}</span>
          </a>
        ))}
      </nav>

      {story.map((c, i) => (
        <Caption key={c.id} c={c} first={i === 0}>
          {extras[c.id]}
        </Caption>
      ))}
    </div>
  );
}

function Caption({ c, first, children }: { c: Scene; first: boolean; children?: ReactNode }) {
  const Title = first ? "h1" : "h2";
  const small = c.id === "question" ? "type-question" : "type-chapter";
  return (
    <section id={c.id} data-scene={c.id} data-long={LONG.has(c.id) || undefined} className="chapter">
      <div className="pin">
        <div className="caption">
          {c.where && <p className="mb-3 font-semibold">{c.where}</p>}
          <Title className={first ? "type-name" : small}>{c.title}</Title>
          {c.text?.map((p) => (
            <p key={p} className={first ? "type-lead" : "type-story"}>
              {p}
            </p>
          ))}
          {children}
          {c.note && <p className="mt-5 text-[0.9375rem]">{c.note}</p>}
          {first && <p className="sr-only">{profile.title}</p>}
        </div>
      </div>
    </section>
  );
}
