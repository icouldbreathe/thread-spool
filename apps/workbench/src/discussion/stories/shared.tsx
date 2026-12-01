import { useArgs } from "storybook/preview-api";
import { fn } from "storybook/test";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { DiscussionHarness } from "../DiscussionHarness";
import { defaultWorkbenchArgs, type WorkbenchArgs } from "../settings";
import { smallFixtureDataset } from "../../fixture/runtime.ts";
import type { FixtureEvent, FixtureFailure } from "../../fixture/runtime.ts";

export type DiscussionArgs = WorkbenchArgs & {
  initialFailure?: FixtureFailure;
  holdRequests?: boolean;
  crashOnRender?: boolean;
};
const requestEvent = fn().mockName("fixture request");
export const observeDefault = (event: FixtureEvent) =>
  requestEvent({ instanceId: "default", ...event });
export const observeSecond = (event: FixtureEvent) =>
  requestEvent({ instanceId: "second", ...event });
export const smallDataset = smallFixtureDataset;

function numberControl(
  name: string,
  category: string,
  min = 0,
  description = "",
): {
  name: string;
  description: string;
  control: { type: "number"; min: number; step: number };
  table: { category: string };
} {
  return { name, description, control: { type: "number", min, step: 1 }, table: { category } };
}
function toggle(
  name: string,
  category: string,
  description = "",
): {
  name: string;
  description: string;
  control: "boolean";
  table: { category: string };
} {
  return { name, description, control: "boolean", table: { category } };
}

const rebuild =
  "Rebuilds data, clears local input/cache/mutations and restores the story fixture setup.";
export const discussionMeta = {
  args: defaultWorkbenchArgs,
  argTypes: {
    initialFailure: { control: false, table: { disable: true } },
    holdRequests: { control: false, table: { disable: true } },
    crashOnRender: { control: false, table: { disable: true } },
    theme: {
      name: "Preset",
      control: "select",
      options: ["light", "dark"],
      description:
        "Base palette: the library default in its light or dark side. The tokens below override it individually.",
      table: { category: "Theme" },
    },
    tokenBackground: {
      name: "Background",
      control: "color",
      description: "Section surface. Left unset, the host page shows through.",
      table: { category: "Theme" },
    },
    tokenForeground: {
      name: "Foreground",
      control: "color",
      table: { category: "Theme" },
    },
    tokenMuted: {
      name: "Muted",
      control: "color",
      description: "Left unset, derived from the background and foreground.",
      table: { category: "Theme" },
    },
    tokenBorder: {
      name: "Border",
      control: "color",
      description: "Left unset, derived from the background and foreground.",
      table: { category: "Theme" },
    },
    tokenSecondary: {
      name: "Grey text",
      control: "color",
      description: "Left unset, derived from the background and foreground.",
      table: { category: "Theme" },
    },
    tokenAccent: {
      name: "Accent",
      control: "color",
      table: { category: "Theme" },
    },
    tokenError: {
      name: "Error",
      control: "color",
      table: { category: "Theme" },
    },
    tokenAvatarRadius: {
      name: "Avatar radius",
      control: "text",
      description: "Any border-radius value, for example 30%, 10px or 50%.",
      table: { category: "Theme" },
    },
    tokenContrast: {
      name: "Contrast",
      control: { type: "range", min: 0.5, max: 2, step: 0.05 },
      description:
        "Strength of the derived quiet colours: surfaces, borders, lines. Text is not scaled. Left unset, 1.",
      table: { category: "Theme" },
    },
    tokenContentWidth: {
      name: "Content width",
      control: "text",
      description: "Widest comment text and inline forms, for example 66ch, 40rem or 100%.",
      table: { category: "Theme" },
    },
    viewer: {
      name: "Viewer",
      control: "select",
      options: ["alice", "guest"],
      table: { category: "Viewer" },
    },
    allowAnonymous: toggle("Guest posting", "Viewer"),
    width: {
      name: "Discussion width",
      control: "select",
      options: ["fluid", "320", "390", "640", "768"],
      description: "Host column width. The browser viewport stays Storybook's.",
      table: { category: "Presentation" },
    },
    showProviderBadge: toggle("Provider badges", "Presentation"),
    identityProviders: {
      name: "Identity providers",
      control: "object",
      description: 'A label and optional iconUrl, keyed by provider id such as "gitlab".',
      table: { category: "Presentation" },
    },
    showHandle: toggle("Handles", "Presentation"),
    showAuthorBadge: toggle("Author badge", "Presentation"),
    defaultAuthenticatedAvatarUrl: {
      name: "Default signed-in picture",
      control: "text",
      table: { category: "Presentation" },
    },
    defaultGuestAvatarUrl: {
      name: "Default guest picture",
      control: "text",
      table: { category: "Presentation" },
    },
    customClasses: toggle("Class overrides", "Presentation"),
    rootCount: numberControl("Root comments", "Data setup", 0, rebuild),
    replyCount: numberControl("Direct replies", "Data setup", 0, rebuild),
    nestedDepth: numberControl("Nested branch depth", "Data setup", 0, rebuild),
    mixedAuthors: toggle("Mixed authors", "Data setup", rebuild),
    deletedParent: toggle("Deleted parent", "Data setup", rebuild),
    includeRootTotal: toggle("Include root total", "Data setup", rebuild),
    sortOptions: {
      name: "Sort options",
      control: "object",
      description: 'The fixture orders by "newest", "oldest" and "most-replies".',
      table: { category: "Pagination" },
    },
    commentsPerPage: numberControl("Roots per page", "Pagination", 1),
    replyPreviewSize: numberControl("Reply preview size", "Pagination"),
    replyFetchSize: numberControl("Reply fetch size", "Pagination", 1),
    replyRevealIncrement: numberControl("Reply reveal increment", "Pagination", 1),
    maxReplyDepth: {
      name: "Maximum reply depth",
      control: "select",
      options: [null, 0, 1, 2, 3, 4, 5, 6, 10],
      description: "null means unlimited. Roots have depth zero.",
      table: { category: "Pagination" },
    },
    maxIndentationDepth: numberControl("Indentation depth", "Pagination"),
    maxCommentLength: numberControl("Comment length limit", "Limits", 1),
    maxDisplayNameLength: numberControl("Guest name length limit", "Limits", 1),
    inputMimeType: {
      name: "Input MIME type",
      control: "text",
      table: { category: "Limits" },
    },
    formHelp: {
      name: "Form help",
      control: "select",
      options: ["off", "formatting", "rules", "both"],
      description: "A sample of what a host might put behind the forms' help button.",
      table: { category: "Limits" },
    },
    delayMs: numberControl(
      "Request delay (ms)",
      "Timing",
      0,
      "Applies to operations started after this setting changes.",
    ),
    commentsStaleTimeMs: numberControl(
      "Comment freshness (ms)",
      "Timing",
      0,
      "How long comment data stays fresh before the next read refetches it.",
    ),
    policyCacheTimeMs: numberControl(
      "Policy freshness (ms)",
      "Timing",
      0,
      "How long the viewer policy is cached.",
    ),
  },
  render: function Render(args) {
    const [, updateArgs] = useArgs<WorkbenchArgs>();
    return (
      <DiscussionHarness
        {...args}
        instanceId="default"
        onViewerChange={(viewer) => updateArgs({ viewer })}
        onEvent={observeDefault}
      />
    );
  },
} satisfies Meta<DiscussionArgs>;

export type DiscussionStory = StoryObj<DiscussionArgs>;
export type PlayContext = Parameters<NonNullable<DiscussionStory["play"]>>[0];
