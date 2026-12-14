import { useEffect, useRef, useState, type ReactNode } from "react";

const palettes = [
  { id: "default", label: "Default" },
  { id: "catppuccin", label: "Catppuccin" },
  { id: "gruvbox", label: "Gruvbox" },
  { id: "nord", label: "Nord" },
] as const;
type Mode = "system" | "light" | "dark";

type PaletteId = (typeof palettes)[number]["id"];

const STORAGE_KEY = "thread-spool-example-appearance";

function load(): { palette: PaletteId; mode: Mode } {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null");
    if (saved && typeof saved === "object" && "palette" in saved && "mode" in saved) {
      const palette = palettes.find((item) => item.id === saved.palette);
      const mode = saved.mode;
      if (palette && (mode === "system" || mode === "light" || mode === "dark"))
        return { palette: palette.id, mode };
    }
  } catch {
    // Storage is unavailable or holds something else: start from the defaults.
  }
  return { palette: "default", mode: "system" };
}

const Icon = ({ children }: { children: ReactNode }) => (
  <svg
    viewBox="0 0 24 24"
    width="18"
    height="18"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    {children}
  </svg>
);

const sun = (
  <Icon>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
  </Icon>
);
const moon = (
  <Icon>
    <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
  </Icon>
);
const brush = (
  <Icon>
    <path d="M18.4 2.6a2 2 0 0 1 2.9 2.8L12 14.7 9.3 12 18.4 2.6Z" />
    <path d="M9.3 12a4 4 0 0 0-4 4c0 1.7-.8 3-2.3 4 3.5 1 7-.2 8.4-2.8A3.5 3.5 0 0 0 9.3 12Z" />
  </Icon>
);

/**
 * Picks the page's colours: a palette, and light or dark (the reader's system setting
 * until they choose). The choice is written to <html>, where shell.css and palettes.css
 * read it, and the library takes its colours from the same place. It is remembered.
 */
export function Appearance() {
  const [{ palette, mode }, setChoice] = useState(load);
  const [systemDark, setSystemDark] = useState(
    () => window.matchMedia("(prefers-color-scheme: dark)").matches,
  );
  const [open, setOpen] = useState(false);
  const menu = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const scheme = mode === "system" ? (systemDark ? "dark" : "light") : mode;

  useEffect(() => {
    const query = window.matchMedia("(prefers-color-scheme: dark)");
    const update = () => setSystemDark(query.matches);
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.palette = palette;
    root.dataset.scheme = scheme;
    root.style.colorScheme = scheme;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ palette, mode }));
    } catch {
      // The choice just isn't remembered.
    }
  }, [palette, mode, scheme]);

  // Close the palette menu on Escape or a click elsewhere.
  useEffect(() => {
    if (!open) return;
    const close = (event: Event) => {
      if (event instanceof KeyboardEvent) {
        if (event.key !== "Escape") return;
        // Keyboard users land back on the button that opened the menu.
        trigger.current?.focus();
      } else if (menu.current?.contains(event.target as Node)) return;
      setOpen(false);
    };
    document.addEventListener("keydown", close);
    document.addEventListener("pointerdown", close);
    return () => {
      document.removeEventListener("keydown", close);
      document.removeEventListener("pointerdown", close);
    };
  }, [open]);

  const next = scheme === "dark" ? "light" : "dark";
  const current = palettes.find((item) => item.id === palette)?.label;

  return (
    <div className="example-appearance">
      <div className="example-menu" ref={menu}>
        <button
          ref={trigger}
          type="button"
          aria-label={`Palette: ${current}`}
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          {brush}
        </button>
        {open && (
          <ul aria-label="Palette">
            {palettes.map(({ id, label }) => (
              <li key={id}>
                <button
                  type="button"
                  aria-pressed={id === palette}
                  onClick={() => {
                    setChoice({ mode, palette: id });
                    setOpen(false);
                    trigger.current?.focus();
                  }}
                >
                  <span className="example-swatch" data-swatch={id} aria-hidden="true" />
                  {label}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <button
        type="button"
        aria-label={`Switch to ${next} theme`}
        onClick={() => setChoice({ palette, mode: next })}
      >
        {scheme === "dark" ? moon : sun}
      </button>
    </div>
  );
}
