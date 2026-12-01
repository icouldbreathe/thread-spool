import { hostBackgrounds } from "../backgrounds";
import type { DiscussionStory } from "./shared";

export type PaletteColours = {
  foreground: string;
  accent: string;
  error: string;
};

/**
 * A theme story set through the four palette tokens alone, pinned to its own host
 * page: Storybook pins a story to the background it names in `globals` and
 * disables the Backgrounds toolbar for it, because the section is transparent and
 * the page is its backdrop. The dark preset supplies `color-scheme: dark`;
 * everything else is derived. The page colour is the host's own, read from
 * `hostBackgrounds`, so the section's background token and the page agree.
 */
export function palette(
  host: keyof typeof hostBackgrounds,
  scheme: "light" | "dark",
  colours: PaletteColours,
  story: string,
  extra: Partial<DiscussionStory["args"]> = {},
): DiscussionStory {
  return {
    globals: { backgrounds: { value: host, grid: false } },
    args: {
      theme: scheme,
      tokenBackground: hostBackgrounds[host].value,
      tokenForeground: colours.foreground,
      tokenAccent: colours.accent,
      tokenError: colours.error,
      ...extra,
    },
    parameters: { docs: { description: { story } } },
  };
}
