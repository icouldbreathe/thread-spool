import { hostBackgrounds } from "./backgrounds";
import { themeTokenProperties, type DiscussionArgs } from "./settings";

export type PaletteColours = {
  foreground: string;
  accent: string;
  error: string;
};

export type Palette = {
  /** The heading on the palette gallery. */
  name: string;
  /** The page colour: a key of `hostBackgrounds`. */
  host: keyof typeof hostBackgrounds;
  scheme: "light" | "dark";
  /** Left out for the library's own palette, which sets no tokens. */
  colours?: PaletteColours;
  /** What was chosen and why. */
  note: string;
  /** Tokens beyond the four above, such as contrast or a directly set muted colour. */
  extra?: Partial<DiscussionArgs>;
};

/**
 * Every palette, once: the Palette toolbar and the gallery both read this table, in the
 * order the gallery shows them. Light and dark sides alternate, and the dark-only
 * palettes come last. Where a palette's own colour reads poorly on its page, a stronger
 * shade of the same hue stands in; each note says which. The values match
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
  catppuccinLatte: {
    name: "Catppuccin Latte",
    host: "latte",
    scheme: "light",
    colours: { foreground: "#4c4f69", accent: "#7921dd", error: "#d20f39" },
    note: "Catppuccin Latte: Base, Text and Red, with Mauve and the grey text in deeper shades so they read on muted surfaces. Contrast 2 strengthens the quiet colours.",
    extra: { tokenContrast: 2, tokenSecondary: "#575970" },
  },
  catppuccinMocha: {
    name: "Catppuccin Mocha",
    host: "mocha",
    scheme: "dark",
    colours: { foreground: "#cdd6f4", accent: "#cba6f7", error: "#f38ba8" },
    note: "Catppuccin Mocha: Base, Text, Mauve and Red.",
  },
  gruvboxLight: {
    name: "Gruvbox Light",
    host: "gruvbox",
    scheme: "light",
    colours: { foreground: "#282828", accent: "#076678", error: "#9d0006" },
    note: "Gruvbox Light: bg0 with the darkest foreground, fg0, and the faded blue and red the light variant uses for text. Contrast 1.5 strengthens the grey text.",
    extra: { tokenContrast: 1.5 },
  },
  gruvboxDark: {
    name: "Gruvbox Dark",
    host: "gruvboxDark",
    scheme: "dark",
    colours: { foreground: "#ebdbb2", accent: "#84a699", error: "#ff503b" },
    note: "Gruvbox Dark: bg0 and fg, with the bright blue, bright red and grey text a shade lighter so they read.",
    extra: { tokenSecondary: "#a99e84" },
  },
  rosePineDawn: {
    name: "Rosé Pine Dawn",
    host: "rosepine",
    scheme: "light",
    colours: { foreground: "#464261", accent: "#286983", error: "#a5566d" },
    note: "Rosé Pine Dawn: base, pine, and its text, love and grey text in a stronger shade of the same hue. Contrast 1.5 strengthens the quiet colours.",
    extra: { tokenContrast: 1.5, tokenSecondary: "#645f75" },
  },
  rosePineMoon: {
    name: "Rosé Pine Moon",
    host: "rosepineMoon",
    scheme: "dark",
    colours: { foreground: "#e0def4", accent: "#9ccfd8", error: "#eb6f92" },
    note: "Rosé Pine Moon: base, text, foam and love. Foam stands in for Dawn's pine, which is too dark to read on Moon.",
  },
  tokyoDay: {
    name: "Tokyo Day",
    host: "tokyoDay",
    scheme: "light",
    colours: { foreground: "#183c98", accent: "#0058c0", error: "#c70042" },
    note: "Tokyo Night Day: its background and surface colours, with its blue text, blue accent and red in deeper shades of the same hue so they read. Contrast 2 strengthens the grey text.",
    extra: { tokenContrast: 2, tokenMuted: "#d0d5e3", tokenBorder: "#b4b9d3" },
  },
  tokyoNight: {
    name: "Tokyo Night",
    host: "tokyo",
    scheme: "dark",
    colours: { foreground: "#c0caf5", accent: "#7aa2f7", error: "#f7768e" },
    note: "Tokyo Night: background, foreground, blue and red, with the grey text a shade lighter.",
    extra: { tokenSecondary: "#888fb0" },
  },
  nordLight: {
    name: "Nord light",
    host: "nordLight",
    scheme: "light",
    colours: { foreground: "#2e3440", accent: "#3f608a", error: "#a94e58" },
    note: "Nord on Snow Storm: nord6 and nord0, with the Frost blue nord10, Aurora red nord11 and the grey text in deeper shades. Contrast 1.5 strengthens the quiet colours.",
    extra: { tokenContrast: 1.5, tokenSecondary: "#5a5e68" },
  },
  nordDark: {
    name: "Nord dark",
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

/** The Palette toolbar's value: a palette's key, or "none" for no palette. */
export type PaletteSetting = PaletteKey | "none";

/** The Palette global of a story, or "none" when it is unset or names no palette. */
export function globalPalette(globals: Record<string, unknown>): PaletteSetting {
  const value = globals.palette;
  return typeof value === "string" && Object.hasOwn(palettes, value)
    ? (value as PaletteKey)
    : "none";
}

/**
 * The args of a palette: the preset, and the four palette tokens unless the palette is the
 * library's own. The page colour is the host's own, read from `hostBackgrounds`, so the
 * section's background token and the page agree.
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
 * What a palette needs on a `.thread-spool-root`: the library's tokens are set on the root
 * itself, so they must be applied there, not on an ancestor. `properties` are the custom
 * properties by their CSS names, `className` carries the scheme (`color-scheme: dark`), and
 * `host` is the page colour the palette is meant to sit on.
 */
export function paletteRoot(key: PaletteKey) {
  const palette = palettes[key];
  return {
    properties: themeTokenProperties(paletteArgs(palette)),
    className: palette.scheme === "dark" ? "workbench-dark" : "",
    host: hostBackgrounds[palette.host].value,
  };
}
