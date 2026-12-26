import { hostBackgrounds } from "./backgrounds";
import { themeTokenProperties, type DiscussionArgs } from "./settings";

type PaletteColours = {
  foreground: string;
  accent: string;
  error: string;
};

export type Palette = {
  name: string;
  /** The page colour: a key of `hostBackgrounds`. */
  host: keyof typeof hostBackgrounds;
  scheme: "light" | "dark";
  /** Left out for the library's own palette, which sets no tokens. */
  colours?: PaletteColours;
  note: string;
  /** Tokens beyond the four above, such as contrast or a directly set muted colour. */
  extra?: Partial<DiscussionArgs>;
};

/**
 * In the order that the gallery shows them. The values match
 * apps/site/src/content/docs/styling/palettes.md, except for Ember.
 */
export const palettes = {
  libraryLight: {
    name: "Library default, light",
    host: "paper",
    scheme: "light",
    note: "The library's own palette on a white host page, with no tokens set.",
  },
  libraryDark: {
    name: "Library default, dark",
    host: "charcoal",
    scheme: "dark",
    note: "The library's own palette under `color-scheme: dark`, with no tokens set. The section stays transparent; only the host page is dark.",
  },
  paperLight: {
    name: "Paper light",
    host: "paperLight",
    scheme: "light",
    colours: { foreground: "#14100c", accent: "#7d4a00", error: "#b42318" },
    note: "Warm off-white with near-black text and an amber accent, for blogs and essays.",
  },
  paperDark: {
    name: "Paper dark",
    host: "paperDark",
    scheme: "dark",
    colours: { foreground: "#ebe5dc", accent: "#e3b071", error: "#f6938a" },
    note: "Paper on a warm near-black page, with a lighter amber.",
  },
  slateLight: {
    name: "Slate light",
    host: "slateLight",
    scheme: "light",
    colours: { foreground: "#0b111c", accent: "#4440cf", error: "#c4243a" },
    note: "Cool off-white with an indigo accent, for docs and product pages.",
  },
  slateDark: {
    name: "Slate dark",
    host: "slateDark",
    scheme: "dark",
    colours: { foreground: "#e1e7f0", accent: "#a3a8ff", error: "#ff939c" },
    note: "Slate on a deep blue-grey page, with a lighter indigo.",
  },
  mossLight: {
    name: "Moss light",
    host: "mossLight",
    scheme: "light",
    colours: { foreground: "#0a120c", accent: "#28623a", error: "#b3261e" },
    note: "Off-white with a green tint and a deep green accent.",
  },
  mossDark: {
    name: "Moss dark",
    host: "mossDark",
    scheme: "dark",
    colours: { foreground: "#e1e9e1", accent: "#86cc95", error: "#f7938b" },
    note: "Moss on a green-black page, with a lighter green.",
  },
  plumLight: {
    name: "Plum light",
    host: "plumLight",
    scheme: "light",
    colours: { foreground: "#170e15", accent: "#8a2d82", error: "#bf2332" },
    note: "Off-white with a violet tint and a plum accent, for personal sites.",
  },
  plumDark: {
    name: "Plum dark",
    host: "plumDark",
    scheme: "dark",
    colours: { foreground: "#ece4ec", accent: "#e29ddb", error: "#ff9490" },
    note: "Plum on a violet-black page, with a lighter pink.",
  },
  nord: {
    name: "Nord",
    host: "nord",
    scheme: "dark",
    colours: { foreground: "#eceff4", accent: "#88c0d0", error: "#e28189" },
    note: "Nord: Polar Night nord0, Snow Storm nord6 and Frost nord8, with the Aurora red nord11 and the grey text in lighter shades; nord11 itself is too soft against nord0.",
    extra: { tokenSecondary: "#acb1b8" },
  },
  black: {
    name: "Black",
    host: "black",
    scheme: "dark",
    colours: { foreground: "#e5e5e5", accent: "#8ab4f8", error: "#f28b82" },
    note: "True black, as on an OLED screen, with neutral text and soft blue and red accents.",
  },
  ember: {
    name: "Ember",
    host: "ink",
    scheme: "dark",
    colours: { foreground: "#e2e8f0", accent: "#ffb454", error: "#ff8a8a" },
    note: "A slate palette with a warm amber accent and neutral muted and border colours, set through the Theme controls. Directly set colours are used as given instead of derived.",
    extra: { tokenMuted: "#1b2026", tokenBorder: "#333b44" },
  },
} satisfies Record<string, Palette>;

export type PaletteKey = keyof typeof palettes;

/** The Palette toolbar's value. */
export type PaletteSetting = PaletteKey | "none";

/** The Palette global of a story, or "none" when it is unset or names no palette. */
export function globalPalette(globals: Record<string, unknown>): PaletteSetting {
  const value = globals.palette;
  return typeof value === "string" && Object.hasOwn(palettes, value)
    ? (value as PaletteKey)
    : "none";
}

/**
 * The preset, and the four palette tokens unless the palette is the library's own. The page colour
 * comes from `hostBackgrounds`, so the token and the page agree.
 */
export function paletteArgs({ scheme, host, colours, extra }: Palette): Partial<DiscussionArgs> {
  return {
    theme: scheme,
    ...(colours && {
      tokenBackground: hostBackgrounds[host].value,
      tokenForeground: colours.foreground,
      tokenAccent: colours.accent,
      tokenError: colours.error,
    }),
    ...extra,
  };
}

/**
 * What a palette needs on a `.thread-spool-root`. The library sets its tokens on the root
 * itself, so values on an ancestor have no effect. `host` is the page colour.
 */
export function paletteRoot(key: PaletteKey) {
  const palette = palettes[key];
  return {
    properties: themeTokenProperties(paletteArgs(palette)),
    className: palette.scheme === "dark" ? "workbench-dark" : "",
    host: hostBackgrounds[palette.host].value,
  };
}
