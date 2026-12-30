import { useState } from "react";
import { about, certifications, education, experience, leadership, profile, skills } from "../data";
import portrait from "../assets/portrait.jpg";
import { DisplayMenu } from "./DisplayMenu";
import { Button, ButtonLink, Section } from "./ui";

export const LINKS = [
  ["Work", "#work"],
  ["About", "#about"],
  ["Experience", "#experience"],
  ["Skills", "#skills"],
] as const;

export function Nav() {
  return (
    <nav aria-label="Main" className="fixed inset-x-0 top-0 z-50 border-b border-line/60 bg-page/85 backdrop-blur-md">
      <div className="wrap flex h-16 items-center gap-7">
        <a href="#top" className="type-item mr-auto">
          {profile.name}
        </a>
        {LINKS.map(([label, href]) => (
          <a key={href} href={href} className="hidden text-base text-dim transition-colors hover:text-ink md:block">
            {label}
          </a>
        ))}
        <a href="#contact" className="hidden text-base font-semibold text-accent transition-colors hover:text-ink md:block">
          Contact
        </a>
        <DisplayMenu links={[...LINKS, ["Contact", "#contact"]]} />
      </div>
    </nav>
  );
}

export function About() {
  return (
    <div className="bg-raised">
      <section id="about" className="wrap grid gap-x-12 gap-y-10 py-20 lg:grid-cols-12 lg:py-32">
        <div className="lg:col-span-8">
          <h2 className="type-section max-w-[22ch]">{about.lead}</h2>
          <div className="mt-8 max-w-[64ch] space-y-5 lg:mt-12">
            {about.body.map((b) => (
              <p key={b}>{b}</p>
            ))}
            <p>
              I'm open to network analytics, telecom automation and 5G/6G roles.
            </p>
          </div>
        </div>
        {/* The photo has a white studio background, so it sits on a pale tile and blends into it. */}
        <div className="order-first w-44 self-start overflow-hidden rounded-lg bg-[#dfe9e7] sm:w-56 lg:order-none lg:col-span-3 lg:col-start-10 lg:w-full">
          <img src={portrait} width={360} height={360} alt="Portrait of Sushmoy Datta" className="block w-full mix-blend-multiply" />
        </div>
      </section>
    </div>
  );
}

export function Experience() {
  return (
    <Section id="experience" title="Operations first, analytics on top.">
      <ol>
        {experience.map((r) => (
          <li key={r.title} className="grid gap-x-12 gap-y-3 border-t border-line py-9 lg:grid-cols-12 lg:py-12">
            <p className="text-dim lg:col-span-3">
              <span className={r.current ? "font-semibold text-accent" : "text-ink"}>{r.when}</span>
              <br />
              {r.place}
            </p>
            <div className="lg:col-span-9">
              <h3 className="type-title max-w-[30ch]">{r.title}</h3>
              <p className="mt-2 text-dim">{r.org}</p>
              <ul className="mt-5 max-w-[72ch] list-disc space-y-2 pl-5 marker:text-dim">
                {r.points.map((pt) => (
                  <li key={pt} className="pl-1">
                    {pt}
                  </li>
                ))}
              </ul>
            </div>
          </li>
        ))}
      </ol>
    </Section>
  );
}

export function Skills() {
  return (
    <Section id="skills" title="From the radio layer to the dashboard.">
      <dl>
        {skills.map((g) => (
          <div key={g.group} className="grid gap-x-12 gap-y-1 border-t border-line py-6 lg:grid-cols-12">
            <dt className="type-item lg:col-span-3">{g.group}</dt>
            <dd className="max-w-[72ch] lg:col-span-9">{g.items.join(", ")}</dd>
          </div>
        ))}
      </dl>
    </Section>
  );
}

export function Credentials() {
  const head = "type-item border-t border-line pt-5 mb-7";
  return (
    <section aria-label="Education, leadership and certifications" className="wrap grid gap-x-12 gap-y-16 pb-20 lg:grid-cols-3 lg:pb-32">
      <div>
        <h2 className={head}>Education</h2>
        <ul className="space-y-7">
          {education.map((e) => (
            <li key={e.degree}>
              <h3 className="font-semibold">{e.degree}</h3>
              <p className="text-dim">{e.school}</p>
              <p className="type-small mt-1 text-dim">
                {e.when}, {e.result}
              </p>
            </li>
          ))}
        </ul>
      </div>
      <div>
        <h2 className={head}>Leadership and awards</h2>
        <ul className="space-y-7">
          {leadership.map((l) => (
            <li key={l.title}>
              <h3 className="font-semibold">{l.title}</h3>
              <p className="text-dim">{l.detail}</p>
            </li>
          ))}
        </ul>
      </div>
      <div>
        <h2 className={head}>Certifications</h2>
        <ul className="space-y-4">
          {certifications.map((c) => (
            <li key={c.name}>
              <h3 className="font-semibold">{c.name}</h3>
              <p className="type-small text-dim">
                {c.by}, {c.year}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function Contact() {
  const [copied, setCopied] = useState<"" | "done" | "failed">("");
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(profile.email);
      setCopied("done");
    } catch {
      setCopied("failed");
    }
    setTimeout(() => setCopied(""), 2500);
  };
  return (
    <footer id="contact" className="on-band bg-accent text-on-accent">
      <div className="wrap pb-10 pt-20 lg:pt-32">
        <h2 className="type-section max-w-[18ch]">Have a network that needs explaining?</h2>
        <p className="mt-6 max-w-[54ch]">
          I'm open to roles and collaborations in network analytics, telecom automation and 5G/6G. Email is the quickest way to reach me.
        </p>
        <a href={`mailto:${profile.email}`} className="type-title mt-10 inline-block break-all underline decoration-1 underline-offset-8 hover:decoration-2">
          {profile.email}
        </a>
        <div className="mt-9 flex flex-wrap gap-3">
          <Button variant="band" onClick={copy} aria-live="polite">
            {copied === "done" ? "Email copied" : copied === "failed" ? "Copy blocked, select it above" : "Copy email"}
          </Button>
          <ButtonLink href={profile.linkedin} variant="bandQuiet">
            LinkedIn
          </ButtonLink>
          <ButtonLink href={profile.github} variant="bandQuiet">
            GitHub
          </ButtonLink>
        </div>
        <p className="type-small mt-20 lg:mt-28">© 2026 {profile.name}</p>
      </div>
    </footer>
  );
}
