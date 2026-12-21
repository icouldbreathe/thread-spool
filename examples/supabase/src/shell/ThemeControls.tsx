import { useEffect, useState, type ReactNode } from "react";
import "./theme.css";
import "./palettes.css";

const palettes = [
  { id: "default", label: "Default" },
  { id: "catppuccin", label: "Catppuccin" },
  { id: "gruvbox", label: "Gruvbox" },
  { id: "nord", label: "Nord" },
];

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

export function ThemeControls() {
  const [paletteIndex, setPaletteIndex] = useState(0);
  const [dark, setDark] = useState(() => window.matchMedia("(prefers-color-scheme: dark)").matches);

  const palette = palettes[paletteIndex];
  const scheme = dark ? "dark" : "light";

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.palette = palette.id;
    root.dataset.scheme = scheme;
    root.style.colorScheme = scheme;
  }, [palette.id, scheme]);

  return (
    <div className="example-theme">
      <button
        type="button"
        aria-label={`Palette: ${palette.label}. Switch to the next one.`}
        title={`Palette: ${palette.label}`}
        onClick={() => setPaletteIndex((index) => (index + 1) % palettes.length)}
      >
        <Icon>
          <path d="M18.4 2.6a2 2 0 0 1 2.9 2.8L12 14.7 9.3 12 18.4 2.6Z" />
          <path d="M9.3 12a4 4 0 0 0-4 4c0 1.7-.8 3-2.3 4 3.5 1 7-.2 8.4-2.8A3.5 3.5 0 0 0 9.3 12Z" />
        </Icon>
      </button>
      <button
        type="button"
        aria-label={`Switch to ${dark ? "light" : "dark"} theme`}
        onClick={() => setDark((value) => !value)}
      >
        <Icon>
          {dark ? (
            <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
          ) : (
            <>
              <circle cx="12" cy="12" r="4" />
              <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
            </>
          )}
        </Icon>
      </button>
    </div>
  );
}
