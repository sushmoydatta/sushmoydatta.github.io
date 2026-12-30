import { projects, type Project } from "../data";
import rcaShot from "../assets/work/rca.webp";
import spectrumShot from "../assets/work/spectrum.webp";
import powercutShot from "../assets/work/powercut.webp";
import { ProjectArt } from "./ProjectArt";
import { Section, TextLink } from "./ui";

const SHOTS = {
  rca: { src: rcaShot, w: 1680, h: 618 },
  spectrum: { src: spectrumShot, w: 1680, h: 1050 },
  powercut: { src: powercutShot, w: 1680, h: 1067 },
};

const get = (id: string) => projects.find((p) => p.id === id)!;

function Shot({ p }: { p: Project }) {
  if (!p.shot) return null;
  const s = SHOTS[p.shot];
  return (
    <a href={p.demo} target="_blank" rel="noreferrer" aria-label={`Open the ${p.title} demo`} className="block overflow-hidden rounded-lg border border-line transition-colors hover:border-accent">
      <img src={s.src} width={s.w} height={s.h} alt={p.shotAlt} loading="lazy" className="block h-auto w-full" />
    </a>
  );
}

function Drawing({ p }: { p: Project }) {
  return (
    <div className="grid place-items-center rounded-lg bg-raised p-8 sm:p-10">
      <div className="aspect-[5/2] w-full max-w-[520px]">{p.art && <ProjectArt kind={p.art} />}</div>
    </div>
  );
}

function Links({ p }: { p: Project }) {
  if (!p.demo && !p.link) return null;
  return (
    <p className="flex flex-wrap gap-x-6 gap-y-2">
      {p.demo && <TextLink href={p.demo}>Open the demo</TextLink>}
      {p.link && <TextLink href={p.link}>Read the code</TextLink>}
    </p>
  );
}

/* `wide` puts the title beside the text, for work that spans the page. */
function Text({ p, wide = false, className = "" }: { p: Project; wide?: boolean; className?: string }) {
  return (
    <div className={`${wide ? "grid gap-x-12 lg:grid-cols-12" : ""} ${className}`}>
      <div className={wide ? "lg:col-span-5" : ""}>
        <h4 className="type-title">{p.title}</h4>
        {p.note && <p className="type-small mt-2 text-dim">{p.note}</p>}
      </div>
      <div className={wide ? "mt-4 lg:col-span-7 lg:mt-1" : "mt-4"}>
        <p className="max-w-[62ch] text-pretty">{p.summary}</p>
        <p className="type-small mt-4 max-w-[62ch] text-dim">{p.stack.join(", ")}</p>
        <div className="mt-5">
          <Links p={p} />
        </div>
      </div>
    </div>
  );
}

/* The analyser's four figures are one reduction, so they are drawn as one shape.
   Column height is on a log scale, stated under the drawing. */
function Funnel({ figures }: { figures: { v: string; l: string }[] }) {
  const num = (v: string) => parseFloat(v) * (v.includes("M") ? 1e6 : v.includes("K") ? 1e3 : 1);
  const top = Math.log10(num(figures[0].v));
  const h = figures.map((f) => ((Math.log10(num(f.v)) - 3) / (top - 3)) * 100);
  return (
    <figure className="mt-12 lg:mt-16">
      <dl className="grid grid-cols-4">
        {figures.map((f, i) => {
          const next = h[i + 1] ?? h[i];
          const [a, b, c] = [(100 - h[i]) / 2, (100 - next) / 2, 62];
          return (
            <div key={f.l} className="flex flex-col">
              <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="order-1 h-24 w-full sm:h-36" aria-hidden>
                <path
                  d={`M0 ${a}H${c}C84 ${a} 78 ${b} 100.5 ${b}V${100 - b}C78 ${100 - b} 84 ${100 - a} ${c} ${100 - a}H0Z`}
                  fill="var(--color-accent)"
                  fillOpacity={0.22 + i * 0.26}
                />
              </svg>
              <dd className="type-item order-2 mt-4 sm:text-3xl sm:font-stretch-[112%]">{f.v}</dd>
              <dt className="type-small order-3 text-dim">{f.l}</dt>
            </div>
          );
        })}
      </dl>
      <figcaption className="type-small mt-4 text-dim">Figures from the original tool. The demo pictured above runs on invented data. Heights use a log scale.</figcaption>
    </figure>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mt-24 first:mt-0 lg:mt-36">
      <h3 className="type-item mb-8 border-t border-line pt-5 lg:mb-12">{title}</h3>
      {children}
    </div>
  );
}

export function Work() {
  const rca = get("rca");
  const power = get("powercut");
  const small = ["cover", "recommend", "wellbeing"].map(get);
  const theses = projects.filter((p) => p.kind === "Research");

  return (
    <Section
      id="work"
      title="Network data, made legible."
      intro="Three builds from Grameenphone and Searchlite, four personal projects in network operations, ML and LLMs, and two theses in wireless and RF."
    >
      <Group title="At Grameenphone and Searchlite">
        <article>
          <Shot p={rca} />
          <Text p={rca} wide className="mt-8 lg:mt-10" />
          {rca.figures && <Funnel figures={rca.figures} />}
        </article>
        <div className="mt-20 grid gap-x-12 gap-y-16 lg:mt-28 lg:grid-cols-12">
          <article className="lg:col-span-7">
            <Shot p={get("spectrum")} />
            <Text p={get("spectrum")} className="mt-8" />
          </article>
          <article className="lg:col-span-5">
            <Drawing p={get("cost")} />
            <Text p={get("cost")} className="mt-8" />
          </article>
        </div>
      </Group>

      <Group title="Personal projects">
        <article className="grid items-center gap-x-12 gap-y-8 lg:grid-cols-12">
          <Text p={power} className="order-2 lg:order-1 lg:col-span-5" />
          <div className="order-1 lg:order-2 lg:col-span-7">
            <Shot p={power} />
          </div>
        </article>
        <div className="mt-16 lg:mt-24">
          {small.map((p) => (
            <article key={p.id} className="grid gap-x-12 gap-y-3 border-t border-line py-8 lg:grid-cols-12">
              <h4 className="type-item lg:col-span-3">{p.title}</h4>
              <div className="lg:col-span-6">
                <p className="max-w-[62ch] text-pretty">{p.summary}</p>
                <p className="type-small mt-3 max-w-[62ch] text-dim">{p.stack.join(", ")}</p>
              </div>
              <div className="lg:col-span-3">
                <Links p={p} />
              </div>
            </article>
          ))}
        </div>
      </Group>

      <Group title="Theses">
        <div className="grid gap-x-12 gap-y-16 lg:grid-cols-2">
          {theses.map((p) => (
            <article key={p.id} className="flex flex-col">
              <Drawing p={p} />
              <Text p={p} className="mt-8 flex-1" />
              {p.figures && (
                <dl className="mt-7 grid grid-cols-3 gap-4">
                  {p.figures.map((f) => (
                    <div key={f.l} className="flex flex-col-reverse justify-end">
                      <dt className="type-small text-dim">{f.l}</dt>
                      <dd className="type-item">{f.v}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </article>
          ))}
        </div>
      </Group>
    </Section>
  );
}
