import type { ReactElement } from "react";
import type { Project } from "../data";

/* A small technical drawing for work that has no screenshot; colours follow the theme.
   Each sits in a 400x160 box and scales to the card. */


function seeded(seed: number) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

export function ProjectArt({ kind }: { kind: NonNullable<Project["art"]> }) {
  const W = "color-mix(in srgb, var(--color-ink) 34%, transparent)";
  const S = "color-mix(in srgb, var(--color-ink) 62%, transparent)";
  const C = "var(--color-accent)";
  const r = seeded(kind.length * 977 + 13);
  let body: ReactElement;

  switch (kind) {
    case "ledger": {
      // ledger rows traced back to source documents
      body = (
        <g>
          {[0, 1, 2, 3, 4].map((i) => {
            const w = 90 + r() * 120;
            return (
              <g key={i}>
                <rect x={20} y={20 + i * 26} width={w} height={6} fill={W} />
                <rect x={300} y={20 + i * 26} width={60 + r() * 20} height={6} fill={i === 2 ? C : S} />
                <line x1={24 + w} y1={23 + i * 26} x2={296} y2={23 + i * 26} stroke={W} strokeDasharray="1 5" />
              </g>
            );
          })}
          <path d="M374 72 h14 v-50 h-10 M388 72 v56 h-10" fill="none" stroke={C} />
        </g>
      );
      break;
    }
    case "irs": {
      // reflecting surface: elements switched on/off, incident and reflected beams
      const cols = 16, rows = 6;
      body = (
        <g>
          <line x1={10} y1={150} x2={150} y2={60} stroke={W} strokeDasharray="3 4" />
          <line x1={250} y1={60} x2={390} y2={150} stroke={C} />
          {Array.from({ length: rows }).map((_, y) =>
            Array.from({ length: cols }).map((__, x) => {
              const on = r() > 0.42;
              return <rect key={`${x}-${y}`} x={120 + x * 10} y={14 + y * 10} width={7} height={7} fill={on ? C : "none"} fillOpacity={on ? 0.75 : 1} stroke={on ? "none" : W} />;
            }),
          )}
        </g>
      );
      break;
    }
    case "antenna": {
      body = (
        <g>
          {[0, 1, 2].map((i) => (
            <path key={i} d={`M${270 + i * 26} ${40 - i * 8} q ${18 + i * 6} 40 0 ${80 + i * 16}`} fill="none" stroke={C} strokeOpacity={1 - i * 0.28} />
          ))}
          <rect x={150} y={36} width={100} height={88} fill="none" stroke={S} />
          <rect x={164} y={50} width={72} height={60} fill={W} fillOpacity={0.25} stroke={S} />
          <rect x={196} y={110} width={8} height={40} fill={C} />
          <line x1={60} y1={150} x2={340} y2={150} stroke={W} />
        </g>
      );
      break;
    }
  }

  return (
    <svg viewBox="0 0 400 160" preserveAspectRatio="xMidYMid meet" className="h-full w-full" aria-hidden>
      {body}
    </svg>
  );
}
