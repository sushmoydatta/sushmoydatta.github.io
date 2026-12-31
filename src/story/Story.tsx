import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { profile, story, type Chapter } from "../data";
import { ButtonLink } from "../components/ui";
import { AT_GATE, PLACE, between, viewAt, type SceneId, type View } from "./camera";
import { pose } from "./Person";
import { Campus, PHONE } from "./Campus";
import { Network, TOWERS, type Health } from "./Network";

const STARS = Array.from({ length: 70 }, (_, i) => ({ x: (i * 61.803) % 100, y: (i * 37.71) % 62, r: 0.8 + ((i * 7) % 5) * 0.28 }));
const clamp = (n: number) => Math.max(0, Math.min(1, n));
const calmQuery = "(prefers-reduced-motion: reduce)";
const SPAN = 1.5; // screens of scrolling that one camera move takes

/* The person takes a moment to walk to where the slider points. */
function useWalk(goal: number) {
  const [x, setX] = useState(goal);
  useEffect(() => {
    if (window.matchMedia(calmQuery).matches) return setX(goal);
    let raf = 0;
    let last = performance.now();
    const step = (now: number) => {
      const max = Math.min(0.05, (now - last) / 1000) * 320;
      last = now;
      setX((v) => (Math.abs(goal - v) <= max ? goal : v + Math.sign(goal - v) * max));
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    const stop = setTimeout(() => cancelAnimationFrame(raf), 2600);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(stop);
    };
  }, [goal]);
  return x;
}

/* One fixed picture behind, one tall column of captions in front. Scrolling moves the camera through the picture. */
export function Story() {
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const scenes = useRef<Partial<Record<SceneId, SVGGElement | null>>>({});
  const [active, setActive] = useState("top");
  const [phone, setPhone] = useState(230);
  const walked = useWalk(phone);
  // The person's journey: 0 standing at the gate, 1 in Dhanbad following the slider.
  const journey = useRef({ e: 0, x: walked, moving: false });
  const person = useCallback(() => {
    const j = journey.current;
    const x = AT_GATE + (j.x - AT_GATE) * j.e;
    const amp = j.e > 0.01 && j.e < 0.99 ? Math.sin(Math.PI * j.e) ** 0.4 : j.moving ? 1 : 0.2;
    pose(stage.current!.querySelector("[data-walker]"), x, Math.sin(x / 15) * amp, clamp(j.e * 4));
  }, []);
  useEffect(() => {
    journey.current.x = walked;
    journey.current.moving = walked !== phone;
    person();
  }, [walked, phone, person]);
  const [health, setHealth] = useState<Health>({ off: null, healed: false });

  useEffect(() => {
    const st = stage.current!;
    const parts = [...root.current!.querySelectorAll<HTMLElement>("[data-chapter]")];
    const calm = window.matchMedia(calmQuery);
    const stacked = window.matchMedia("(max-width: 899px) and (orientation: portrait)");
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

      // Which chapter is pinned, how far through it we are (t), and how far towards the next one (u).
      let i = 0;
      parts.forEach((p, n) => p.getBoundingClientRect().top + lag <= h * SPAN && n > 0 && (i = n));
      const top = parts[i].getBoundingClientRect().top + lag;
      let u = 0;
      if (i > 0 && top > 0) {
        i -= 1;
        u = clamp(1 - top / (h * SPAN));
      }
      const box = parts[i].getBoundingClientRect();
      const t = u > 0 ? 1 : clamp(-(box.top + lag) / Math.max(1, box.height - h * SPAN));
      if (calm.matches) {
        i = Math.min(parts.length - 1, i + Math.round(u));
        u = 0;
      }
      const id = parts[i].dataset.chapter!;
      const next = parts[i + 1]?.dataset.chapter;
      const a = viewAt(id, narrow);
      // Art keeps to the right of the captions on wide screens, and fills the room above them on phones.
      const room = (n: number) => innerHeight - parts[n].querySelector<HTMLElement>(".caption")!.offsetHeight - 40;
      const free = Math.max(150, next && u > 0 ? room(i) + (room(i + 1) - room(i)) * u : room(i));
      const unit = narrow ? Math.min(w / 760, (free - 56) / 640) : Math.min(h / 860, w / 1420);
      const cx = narrow ? w / 2 : w * 0.655;
      const cy = narrow ? 56 + (free - 56) * 0.5 : h * 0.51;
      const moved: View = next && u > 0 ? between(a, viewAt(next, narrow), u) : a;
      // The camera never quite stops: it creeps closer while a chapter is being read.
      const v: View = { ...moved, z: moved.z * (calm.matches ? 1 : 1 + 0.06 * t * (1 - u)) };

      for (const key of Object.keys(PLACE) as SceneId[]) {
        const p = PLACE[key];
        const s = v.z * p.s * unit;
        const g = scenes.current[key];
        if (!g) continue;
        const shown = key === "campus" ? clamp((s / unit - 0.12) * 5) : clamp((4 - v.z) / 1.8);
        g.style.display = shown > 0.004 ? "" : "none";
        g.style.opacity = String(shown);
        g.setAttribute(
          "transform",
          `translate(${(cx + (p.x - v.x) * v.z * unit).toFixed(2)} ${(cy + (p.y - v.y) * v.z * unit).toFixed(2)}) scale(${s.toFixed(5)})`,
        );
      }

      // Walk to Dhanbad while the camera travels there.
      const moving = id === "antenna" && next === "elements" ? u : 0;
      const order = parts.findIndex((p) => p.dataset.chapter === "elements");
      journey.current.e = i >= order ? 1 : moving * moving * (3 - 2 * moving);
      person();

      const css = st.style;
      root.current!.style.setProperty("--sky", v.look.sky);
      root.current!.style.setProperty("--ink", v.look.ink);
      css.setProperty("--land", v.look.land);
      css.setProperty("--stars", String(v.look.stars));
      css.setProperty("--sun", String(v.look.sun));
      css.setProperty("--e", v.explode.toFixed(3));
      const still = calm.matches;
      css.setProperty("--f", id === "next" ? (still ? "1" : (t * 1.15 * (1 - clamp(u * 2.5))).toFixed(3)) : "0");
      parts.forEach((p, n) => p.style.setProperty("--show", String(still ? 1 : n === i ? 1 - clamp(u * 2.6) : n === i + 1 ? clamp((u - 0.62) * 2.7) : 0)));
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
  }, [person]);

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
        <ButtonLink href="#antenna">Start the story</ButtonLink>
      </p>
    ),
    elements: (
      <label className="mt-6 block max-w-xs font-semibold">
        Walk with the phone
        <input type="range" min={PHONE.min} max={PHONE.max} value={phone} onChange={(e) => setPhone(+e.target.value)} className="slider mt-2 block w-full" />
        <span className="block font-normal">30 of 1,000 elements on</span>
      </label>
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
  };

  return (
    <div ref={root} className="story" data-active={active}>
      <div className="track">
        <div ref={stage} className="stage">
          <svg
            className="absolute inset-0 h-full w-full"
            role="img"
            aria-label="An illustration that follows the story, from an antenna on a wrist out to a whole mobile network"
          >
            <g className="stars">
              {STARS.map((s, i) => (
                <circle key={i} cx={`${s.x}%`} cy={`${s.y}%`} r={s.r} fill="#fbf0dc" />
              ))}
            </g>
            <circle className="sun" cx="78%" cy="0" r="9vmin" fill="#fff3c9" />
            <g ref={(e) => void (scenes.current.network = e)}>
              <Network health={health} onTap={tap} />
            </g>
            <g ref={(e) => void (scenes.current.campus = e)}>
              <Campus phone={walked} onPhone={setPhone} />
            </g>
          </svg>
        </div>
      </div>
      <div className="track z-30">
        <a href="#work" className="skip">
          Skip to my work
        </a>
      </div>

      <nav aria-label="Chapters" className="chapters">
        {story.map((c) => (
          <a key={c.id} href={`#${c.id}`} aria-current={active === c.id ? "step" : undefined}>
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

function Caption({ c, first, children }: { c: Chapter; first: boolean; children?: ReactNode }) {
  const Title = first ? "h1" : "h2";
  return (
    <section id={c.id} data-chapter={c.id} className="chapter">
      <div className="pin">
        <div className="caption">
          {c.where && <p className="mb-3 font-semibold">{c.where}</p>}
          <Title className={first ? "type-name" : c.id === "question" ? "type-question" : "type-chapter"}>{c.title}</Title>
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
