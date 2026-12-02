/**
 * Host-page backgrounds for the workbench, selected with Storybook's
 * Backgrounds toolbar, which also supplies the page colour of each palette. The
 * workbench paints the page itself only for a chosen palette and on docs pages;
 * otherwise these are the host surfaces the discussion is tried against.
 */
export const hostBackgrounds = {
  paper: { name: "Paper", value: "#ffffff" },
  linen: { name: "Linen", value: "#f4f5f7" },
  cool: { name: "Cool tint", value: "#e8edf7" },
  sage: { name: "Sage", value: "#eef2ec" },
  sand: { name: "Sand", value: "#f4efe6" },
  slate: { name: "Slate", value: "#cbd5e1" },
  ink: { name: "Ink", value: "#0b1220" },
  charcoal: { name: "Charcoal", value: "#222222" },
  black: { name: "Black", value: "#000000" },
  // The page colours of the palettes in `palettes` (stories/themes.ts).
  latte: { name: "Catppuccin Latte", value: "#eff1f5" },
  mocha: { name: "Catppuccin Mocha", value: "#1e1e2e" },
  gruvbox: { name: "Gruvbox Light", value: "#fbf1c7" },
  gruvboxDark: { name: "Gruvbox Dark", value: "#282828" },
  rosepine: { name: "Rosé Pine Dawn", value: "#faf4ed" },
  rosepineMoon: { name: "Rosé Pine Moon", value: "#232136" },
  tokyoDay: { name: "Tokyo Day", value: "#e1e2e7" },
  tokyo: { name: "Tokyo Night", value: "#1a1b26" },
  nordLight: { name: "Nord Light", value: "#eceff4" },
  nord: { name: "Nord", value: "#2e3440" },
} as const;

/** Enough to decide whether the workbench chrome needs light or dark ink. */
export function isDarkBackground(color: string) {
  const match = /^#?([\da-f]{3}|[\da-f]{6})$/i.exec(color.trim());
  if (!match) return false;
  let hex = match[1];
  if (hex.length === 3) hex = [...hex].map((part) => part + part).join("");
  const [r, g, b] = [0, 2, 4].map((offset) => Number.parseInt(hex.slice(offset, offset + 2), 16));
  return (r * 299 + g * 587 + b * 114) / 1000 < 128;
}
