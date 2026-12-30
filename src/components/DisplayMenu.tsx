import { useEffect, useRef, useState } from "react";
import { LAYOUTS, THEMES, useSettings, type Layout, type Theme } from "../settings";

/* Nav control: pick colour theme and layout. On phones it also holds the page links. */
export function DisplayMenu({ links }: { links: readonly (readonly [string, string])[] }) {
  const { theme, setTheme, layout, setLayout } = useSettings();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-label="Menu and display settings"
        aria-expanded={open}
        aria-controls="display-panel"
        onClick={() => setOpen((o) => !o)}
        className="flex h-11 min-w-11 cursor-pointer items-center justify-center gap-2 rounded-md border border-line px-3 text-base text-ink transition-colors hover:border-ink/60"
      >
        <span className="md:hidden">Menu</span>
        <ThemeIcon theme={theme} />
      </button>

      {open && (
        <div
          id="display-panel"
          className="absolute right-0 top-[calc(100%+10px)] z-50 w-[min(20rem,calc(100vw-2.5rem))] rounded-lg border border-line bg-raised p-5"
        >
          <ul className="mb-5 border-b border-line pb-4 md:hidden">
            {links.map(([label, href]) => (
              <li key={href}>
                <a href={href} onClick={() => setOpen(false)} className="type-item block py-2">
                  {label}
                </a>
              </li>
            ))}
          </ul>
          <Choice<Theme> label="Theme" options={THEMES} value={theme} onChange={setTheme} />
          <Choice<Layout> label="Layout" options={LAYOUTS} value={layout} onChange={setLayout} />
          <p className="type-small mt-3 text-dim">
            {layout === "simple"
              ? "Smaller headings and no animation."
              : "Full-size headings, and the map animates."}
          </p>
        </div>
      )}
    </div>
  );
}

function Choice<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly { id: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <fieldset className="mt-4 first:mt-0">
      <legend className="type-small text-dim">{label}</legend>
      <div className="mt-2 grid gap-1.5" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
        {options.map((o) => {
          const on = o.id === value;
          return (
            <button
              key={o.id}
              type="button"
              aria-pressed={on}
              onClick={() => onChange(o.id)}
              className={`type-small min-h-11 cursor-pointer rounded-md border px-2 transition-colors ${
                on ? "border-accent bg-accent font-semibold text-on-accent" : "border-line text-ink hover:border-ink/60"
              }`}
            >
              {o.label}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

function ThemeIcon({ theme }: { theme: Theme }) {
  const common = { fill: "none", stroke: "currentColor", strokeWidth: 1.5 } as const;
  return (
    <svg viewBox="0 0 20 20" className="size-[18px]" aria-hidden>
      {theme === "night" && <path d="M15.5 12.5A6.5 6.5 0 0 1 7.5 4.5a6.5 6.5 0 1 0 8 8Z" {...common} />}
      {theme === "day" && (
        <g {...common}>
          <circle cx="10" cy="10" r="3.5" />
          <path d="M10 1.5v2.5M10 16v2.5M1.5 10H4M16 10h2.5M4 4l1.8 1.8M14.2 14.2 16 16M4 16l1.8-1.8M14.2 5.8 16 4" />
        </g>
      )}
      {theme === "blueprint" && <path d="M2.5 2.5h15v15h-15ZM7.5 2.5v15M12.5 2.5v15M2.5 7.5h15M2.5 12.5h15" {...common} />}
    </svg>
  );
}
