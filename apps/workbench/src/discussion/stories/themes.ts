import type { DiscussionStory } from "./shared";

export type PaletteColours = {
  background: string;
  foreground: string;
  accent: string;
  error: string;
};

/**
 * A theme story set through the four palette tokens alone, pinned to its own host
 * page: Storybook pins a story to the background it names in `globals` and
 * disables the Backgrounds toolbar for it, because the section is transparent and
 * the page is its backdrop. The night preset supplies `color-scheme: dark`;
 * everything else is derived.
 */
export function palette(
  host: string,
  scheme: "light" | "night",
  colours: PaletteColours,
  story: string,
  extra: Partial<DiscussionStory["args"]> = {},
): DiscussionStory {
  return {
    globals: { backgrounds: { value: host, grid: false } },
    args: {
      theme: scheme,
      tokenBackground: colours.background,
      tokenForeground: colours.foreground,
      tokenAccent: colours.accent,
      tokenError: colours.error,
      ...extra,
    },
    parameters: { docs: { description: { story } } },
  };
}
