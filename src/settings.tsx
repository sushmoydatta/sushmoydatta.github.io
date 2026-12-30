import { createContext, useContext, useEffect, useState, useSyncExternalStore, type ReactNode } from "react";

/* Visitor display settings: colour theme and layout.
   Stored in localStorage and mirrored onto <html data-theme data-layout>,
   so CSS (index.css) and components read the same values.
   index.html applies the saved values before React loads, so there is no flash. */

export const THEMES = [
  { id: "night", label: "Night" },
  { id: "day", label: "Day" },
  { id: "blueprint", label: "Blueprint" },
] as const;
export type Theme = (typeof THEMES)[number]["id"];

export const LAYOUTS = [
  { id: "showcase", label: "Showcase" },
  { id: "simple", label: "Simple" },
] as const;
export type Layout = (typeof LAYOUTS)[number]["id"];

/* Colours for the hero map, which is drawn in WebGL and cannot read CSS variables.
   base = no signal, high = strongest. Keep `base` in step with --color-page in index.css. */
export const MAP_COLOURS: Record<Theme, { base: string; mid: string; high: string; fault: string }> = {
  night: { base: "#0d2229", mid: "#236c74", high: "#ffd6a0", fault: "#ff7a62" },
  day: { base: "#e3ebea", mid: "#8dbdbd", high: "#0b5360", fault: "#c9432b" },
  blueprint: { base: "#0c3a6b", mid: "#3d7cbd", high: "#ffffff", fault: "#ff8a8a" },
};

const KEYS = { theme: "sd-theme", layout: "sd-layout" };

function load<T extends string>(key: string, options: readonly { id: T }[], fallback: T): T {
  try {
    const v = localStorage.getItem(key);
    if (options.some((o) => o.id === v)) return v as T;
  } catch {
    /* storage blocked: use the default */
  }
  return fallback;
}

function save(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* storage blocked: the choice lasts for this visit only */
  }
}

type Settings = {
  theme: Theme;
  layout: Layout;
  setTheme: (t: Theme) => void;
  setLayout: (l: Layout) => void;
};

const Ctx = createContext<Settings | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>(() => load(KEYS.theme, THEMES, "night"));
  const [layout, setLayout] = useState<Layout>(() => load(KEYS.layout, LAYOUTS, "showcase"));

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", MAP_COLOURS[theme].base);
    save(KEYS.theme, theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.dataset.layout = layout;
    save(KEYS.layout, layout);
  }, [layout]);

  return <Ctx.Provider value={{ theme, layout, setTheme, setLayout }}>{children}</Ctx.Provider>;
}

export function useSettings() {
  const s = useContext(Ctx);
  if (!s) throw new Error("useSettings must be used inside <SettingsProvider>");
  return s;
}

const REDUCE = "(prefers-reduced-motion: reduce)";
const watchReduce = (fn: () => void) => {
  const m = window.matchMedia(REDUCE);
  m.addEventListener("change", fn);
  return () => m.removeEventListener("change", fn);
};

/* True when motion should be kept to a minimum: the visitor's OS asks for
   reduced motion, or they picked the Simple layout. */
export function useCalm() {
  const os = useSyncExternalStore(watchReduce, () => window.matchMedia(REDUCE).matches);
  const { layout } = useSettings();
  return os || layout === "simple";
}
