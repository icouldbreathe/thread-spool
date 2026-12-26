/**
 * Host-page backgrounds for Storybook's Backgrounds toolbar. The workbench paints the page itself
 * only for a chosen palette and on docs pages.
 */
export const hostBackgrounds = {
  paper: { name: "White", value: "#ffffff" },
  linen: { name: "Linen", value: "#f4f5f7" },
  cool: { name: "Cool tint", value: "#e8edf7" },
  sage: { name: "Sage", value: "#eef2ec" },
  sand: { name: "Sand", value: "#f4efe6" },
  slate: { name: "Blue grey", value: "#cbd5e1" },
  ink: { name: "Ink", value: "#0b1220" },
  charcoal: { name: "Charcoal", value: "#222222" },
  black: { name: "Black", value: "#000000" },
  // The page colours of the palettes in `palettes` (palettes.ts).
  paperLight: { name: "Paper light", value: "#faf7f2" },
  paperDark: { name: "Paper dark", value: "#1d1a17" },
  slateLight: { name: "Slate light", value: "#f7f9fc" },
  slateDark: { name: "Slate dark", value: "#131a26" },
  mossLight: { name: "Moss light", value: "#f4f7f2" },
  mossDark: { name: "Moss dark", value: "#171d18" },
  plumLight: { name: "Plum light", value: "#fbf7fa" },
  plumDark: { name: "Plum dark", value: "#1f1a20" },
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
