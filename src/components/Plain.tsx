import type { ReactNode } from "react";
import { certifications, education, experience, leadership, profile, projects, skills, type Project } from "../data";
import portrait from "../assets/portrait.jpg";
import rcaShot from "../assets/work/rca.webp";
import spectrumShot from "../assets/work/spectrum.webp";
import powercutShot from "../assets/work/powercut.webp";
import { ButtonLink, TextLink } from "./ui";

const SHOTS = { rca: [rcaShot, 618], spectrum: [spectrumShot, 1050], powercut: [powercutShot, 1067] } as const;

export function Contact() {
  return (
    <section id="contact" className="bg-[#a9dce3] text-plum">
      <div className="wrap grid gap-10 pb-24 pt-10 md:grid-cols-[1fr_auto] md:items-end lg:pb-32">
        <div>
          <h2 className="type-chapter">Let's work on it</h2>
          <p className="type-story max-w-[46ch]">I'm open to roles and collaborations in network analytics, telecom automation and 5G/6G.</p>
          <p className="mt-6 break-all text-xl">
            <TextLink href={`mailto:${profile.email}`}>{profile.email}</TextLink>
          </p>
          <p className="mt-6 flex flex-wrap gap-3">
            <ButtonLink href={profile.linkedin}>LinkedIn</ButtonLink>
            <ButtonLink href={profile.github} variant="quiet">
              GitHub
            </ButtonLink>
          </p>
        </div>
        {/* The photo has a white studio background, so it blends into a pale disc. */}
        <div className="size-44 overflow-hidden rounded-full bg-[#fff3c9] lg:size-60">
          <img src={portrait} width={360} height={360} alt="Portrait of Sushmoy Datta" className="mix-blend-multiply" />
        </div>
      </div>
    </section>
  );
}

function Row({ side, children }: { side: ReactNode; children: ReactNode }) {
  return (
    <div className="grid gap-x-12 gap-y-3 py-7 lg:grid-cols-[16rem_1fr]">
      <div className="text-[#5d4f6b]">{side}</div>
      <div className="max-w-[68ch]">{children}</div>
    </div>
  );
}

function ProjectRow({ p }: { p: Project }) {
  const shot = p.shot && SHOTS[p.shot];
  return (
    <Row side={p.note ?? p.kind}>
      <h4 className="type-item">{p.title}</h4>
      <p className="mt-2">{p.summary}</p>
      {p.figures && <p className="mt-2 font-semibold">{p.figures.map((f) => `${f.v} ${f.l}`).join(", ")}</p>}
      <p className="mt-2 text-[#5d4f6b]">{p.stack.join(", ")}</p>
      {shot && p.demo && (
        <a href={p.demo} target="_blank" rel="noreferrer" aria-label={`Open the ${p.title} demo`} className="mt-5 block">
          <img src={shot[0]} width={1680} height={shot[1]} alt={p.shotAlt} loading="lazy" className="h-auto w-full rounded-md border border-plum/20" />
        </a>
      )}
      {(p.demo || p.link) && (
        <p className="mt-4 flex gap-6">
          {p.demo && <TextLink href={p.demo}>Open the demo</TextLink>}
          {p.link && <TextLink href={p.link}>Read the code</TextLink>}
        </p>
      )}
    </Row>
  );
}

const Block = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="mt-16 lg:mt-24">
    <h3 className="type-block border-b-2 border-plum pb-3">{title}</h3>
    <div className="divide-y divide-plum/15">{children}</div>
  </section>
);

/* The short version: everything on one plain page, for readers who skip the story. */
export function Plain() {
  return (
    <section id="work" className="bg-white text-plum">
      <div className="wrap py-20 lg:py-28">
        <h2 className="type-chapter">My work, the plain version</h2>
        <p className="type-story max-w-[60ch]">
          {profile.title}, {profile.location}. {profile.tagline}
        </p>
        <Block title="Experience">
          {experience.map((r) => (
            <Row key={r.title} side={<>{r.when}<br />{r.place}</>}>
              <h4 className="type-item">{r.title}</h4>
              <p className="text-[#5d4f6b]">{r.org}</p>
              <ul className="mt-3 list-disc space-y-1.5 pl-5">
                {r.points.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </Row>
          ))}
        </Block>
        {([["Work projects", "Work"], ["Personal projects", "Personal"], ["Theses", "Research"]] as const).map(([title, kind]) => (
          <Block key={kind} title={title}>
            {projects.filter((p) => p.kind === kind).map((p) => (
              <ProjectRow key={p.id} p={p} />
            ))}
          </Block>
        ))}
        <Block title="Skills">
          {skills.map((g) => (
            <Row key={g.group} side={g.group}>
              {g.items.join(", ")}
            </Row>
          ))}
        </Block>
        <Block title="Education">
          {education.map((e) => (
            <Row key={e.degree} side={e.when}>
              <h4 className="type-item">{e.degree}</h4>
              <p>
                {e.school}. {e.result}
              </p>
            </Row>
          ))}
        </Block>
        <Block title="Leadership and awards">
          {leadership.map((l) => (
            <Row key={l.title} side={l.title}>
              {l.detail}
            </Row>
          ))}
        </Block>
        <Block title="Certificates">
          {certifications.map((c) => (
            <Row key={c.name} side={c.year}>
              {c.name}, {c.by}
            </Row>
          ))}
        </Block>
      </div>
    </section>
  );
}
