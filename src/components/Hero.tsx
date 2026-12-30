import { useRef } from "react";
import { profile } from "../data";
import { SiteMarks, useNetwork, type NetworkView } from "./Coverage";
import { Button, ButtonLink } from "./ui";

/* The opening screen is a working model of the job: a mobile network that loses a site
   and has to cover the gap. Visitors can switch sites off themselves. */
export function Hero() {
  const host = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const { view, marks, hover } = useNetwork(host, canvas);

  return (
    <header ref={host} id="top" className={`relative flex min-h-[max(100svh,46rem)] flex-col justify-end overflow-hidden ${hover >= 0 ? "cursor-pointer" : ""}`}>
      <canvas ref={canvas} aria-hidden className="absolute inset-0 h-full w-full" />
      <SiteMarks marks={marks} hover={hover} />
      <div aria-hidden className="hero-shade pointer-events-none absolute inset-0" />

      <div className="pointer-events-none relative w-full pb-10 pt-[22rem] lg:pb-14">
        <div className="wrap">
          <h1 className="type-name -ml-[0.04em]">{profile.name}</h1>
          <div className="mt-7 grid gap-x-12 gap-y-9 lg:mt-10 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-7">
              <p className="max-w-[56ch] text-[clamp(1.125rem,1.45vw,1.375rem)] leading-normal text-pretty">
                {profile.title} in {profile.location}. {profile.tagline}
              </p>
              <div className="pointer-events-auto mt-7 flex w-fit flex-wrap gap-3">
                <ButtonLink href="#work">See the work</ButtonLink>
                <ButtonLink href="#contact" variant="quiet">
                  Get in touch
                </ButtonLink>
              </div>
            </div>
            {view.ready && <MapPanel view={view} />}
          </div>
        </div>
      </div>
    </header>
  );
}

function MapPanel({ view }: { view: NetworkView }) {
  const pct = (n: number) => `${n.toFixed(1)}%`;
  const text = {
    idle: `This is a simulated network of ${view.sites} sites. Select any site on the map to switch it off.`,
    down: "A site is off. The hatched area has no signal.",
    repairing: "Neighbouring sectors are turning up to cover the gap.",
    repaired: `${view.raised} neighbouring ${view.raised === 1 ? "sector" : "sectors"} turned up, taking coverage from ${pct(view.low)} to ${pct(view.coverage)}. Select another site to try again.`,
  }[view.phase];

  return (
    <div className="pointer-events-auto lg:col-span-4 lg:col-start-9">
      <p className="flex items-baseline gap-3">
        <span className="type-title">{pct(view.coverage)}</span>
        <span className="text-dim">of the map covered</span>
      </p>
      <p className="type-small mt-2 min-h-[4.5em] max-w-[44ch] text-dim" aria-live="polite">
        {text}
      </p>
      <div className="mt-3 flex flex-wrap gap-x-6 gap-y-2">
        <Button variant="quiet" onClick={view.failOne}>
          Switch off a site
        </Button>
        {view.off > 0 && (
          <Button variant="quiet" onClick={view.restore}>
            Restore all sites
          </Button>
        )}
      </div>
    </div>
  );
}
