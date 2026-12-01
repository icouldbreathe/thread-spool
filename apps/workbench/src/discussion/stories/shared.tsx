import { useArgs } from "storybook/preview-api";
import { fn } from "storybook/test";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { DiscussionHarness } from "../DiscussionHarness";
import {
  dataSetupKeys,
  defaultWorkbenchArgs,
  themeTokens,
  type DataSetupKey,
  type DiscussionArgs,
  type WorkbenchArgs,
} from "../settings";
import { smallFixtureDataset } from "../../fixture/runtime.ts";
import type { FixtureEvent } from "../../fixture/runtime.ts";

export type { DiscussionArgs };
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

const themeTokenArgTypes = Object.fromEntries(
  themeTokens.map((token) => [
    token.arg,
    {
      name: token.name,
      control: token.control,
      ...("description" in token ? { description: token.description } : {}),
      table: { category: "Theme" },
    },
  ]),
);

// Typed by `DataSetupKey`, so the controls and `dataSetupKeys` cannot drift apart.
const dataSetupControls = {
  rootCount: numberControl("Root comments", "Data setup"),
  replyCount: numberControl("Direct replies", "Data setup"),
  nestedDepth: numberControl("Nested branch depth", "Data setup"),
  mixedAuthors: toggle("Mixed authors", "Data setup"),
  deletedParent: toggle("Deleted parent", "Data setup"),
  includeRootTotal: toggle("Include root total", "Data setup"),
} satisfies Record<DataSetupKey, unknown>;
const dataSetupArgTypes = Object.fromEntries(
  dataSetupKeys.map((key) => [key, { ...dataSetupControls[key], description: rebuild }]),
) as typeof dataSetupControls;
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
    ...themeTokenArgTypes,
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
    ...dataSetupArgTypes,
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
