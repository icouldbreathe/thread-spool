import { useArgs } from "storybook/preview-api";
import { fn } from "storybook/test";
import type { ArgTypes, Decorator, StoryContext } from "@storybook/react-vite";
import { hostBackgrounds, isDarkBackground } from "../backgrounds";
import { DiscussionHarness } from "../DiscussionHarness";
import {
  dataSetupKeys,
  defaultWorkbenchArgs,
  generatedDataKeys,
  pick,
  themeTokens,
  type DataSetupKey,
  type DiscussionArgs,
  type ResolvedArgs,
  type WorkbenchArgs,
} from "../settings";
import { failurePresets } from "../../fixture/failurePresets";
import { globalPalette, paletteArgs, palettes, type PaletteSetting } from "../palettes";
import { smallFixtureDataset } from "../../fixture/runtime";
import type { FixtureEvent, FixtureSeed } from "../../fixture/runtime";

export type { DiscussionArgs };

/**
 * The args the harness takes. The toolbar's palette is the base: its scheme replaces the
 * Preset, and its tokens apply wherever the token controls are unset, so a token set by hand
 * wins. Storybook maps a failure key before render; a key that arrives unmapped resolves here.
 */
export function resolveArgs(
  { initialFailure, ...args }: DiscussionArgs,
  palette: PaletteSetting = "none",
): ResolvedArgs {
  const set = Object.fromEntries(
    themeTokens.flatMap(({ arg }) =>
      args[arg] === undefined || args[arg] === "" ? [] : [[arg, args[arg]]],
    ),
  );
  return {
    ...pick(defaultWorkbenchArgs, generatedDataKeys),
    ...args,
    ...(palette !== "none" && paletteArgs(palettes[palette])),
    ...set,
    initialFailure:
      typeof initialFailure === "string" ? failurePresets[initialFailure].failure : initialFailure,
  };
}
const requestEvent = fn().mockName("fixture request");
export const observeDefault = (event: FixtureEvent) =>
  requestEvent({ instanceId: "default", ...event });
export const observeSecond = (event: FixtureEvent) =>
  requestEvent({ instanceId: "second", ...event });
/** One generated root without replies. Tests and stories that assert on its text pin it here. */
export const smallDataset = {
  ...smallFixtureDataset,
  dataset: "generated",
} satisfies Partial<FixtureSeed>;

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

const datasetLabels = { realistic: "Realistic", edgeCases: "Edge cases", generated: "Generated" };
// Typed by `DataSetupKey`, so the controls and `dataSetupKeys` cannot drift apart.
const dataSetupControls = {
  dataset: {
    name: "Dataset",
    description:
      "Realistic is a natural discussion, Edge cases has one comment for each awkward case, and Generated builds comments from counts: the count controls appear when it is chosen.",
    control: { type: "select" as const, labels: datasetLabels },
    options: ["realistic", "edgeCases", "generated"],
    table: { category: "Data setup" },
  },
  rootCount: numberControl("Root comments", "Data setup"),
  replyCount: numberControl("Direct replies", "Data setup"),
  nestedDepth: numberControl("Nested branch depth", "Data setup"),
  mixedAuthors: toggle("Mixed authors", "Data setup"),
  deletedParent: toggle("Deleted parent", "Data setup"),
  includeRootTotal: toggle("Include root total", "Data setup"),
} satisfies Record<DataSetupKey, unknown>;
const dataSetupArgTypes = Object.fromEntries(
  dataSetupKeys.map((key) => {
    const own = dataSetupControls[key].description;
    return [
      key,
      {
        ...dataSetupControls[key],
        description: own ? `${own} ${rebuild}` : rebuild,
        // The count controls build the generated dataset, so they show for it alone.
        ...((generatedDataKeys as readonly string[]).includes(key) && {
          if: { arg: "dataset", eq: "generated" },
        }),
      },
    ];
  }),
) as typeof dataSetupControls;
/**
 * Backgrounds keeps the chosen option key (`ink`) in globals and the colour in the
 * palette. The workbench only needs the colour: it flips its own chrome for the
 * dark host pages. On the canvas page Storybook paints the page; on a docs page the
 * decorator below does. A palette from the Palette toolbar brings its own host page, which
 * overrides the Backgrounds toolbar.
 */
function hostBackgroundColor(context: Parameters<Decorator>[1]) {
  const palette = globalPalette(context.globals);
  if (palette !== "none") return hostBackgrounds[palettes[palette].host].value;
  const global = context.globals.backgrounds;
  const name = typeof global === "string" ? global : global?.value;
  if (!name) return undefined;
  const option = (context.parameters.backgrounds?.options ?? hostBackgrounds)[name];
  return typeof option === "string" ? option : (option?.value ?? name);
}

/**
 * Wraps a discussion story in the host page chrome. Decorators listed first sit innermost,
 * so a story that adds its own must put this one last to keep it outermost.
 *
 * On a docs page the stories share one document, so none of them fills the viewport.
 */
export const withHostBackground: Decorator = (Story, context) => {
  const color = hostBackgroundColor(context);
  const classes = ["workbench-host"];
  if (context.viewMode !== "docs") classes.push("workbench-host-page");
  if (color && isDarkBackground(color)) classes.push("workbench-host-dark");
  // On a docs page Storybook paints a background behind a story only inside a Canvas block,
  // so the host page is painted here.
  // A chosen palette paints the page in the story view too, which fills the viewport.
  const style =
    color && (context.viewMode === "docs" || globalPalette(context.globals) !== "none")
      ? { background: color }
      : undefined;
  return (
    <div className={classes.join(" ")} style={style}>
      <Story />
    </div>
  );
};

/**
 * Fills each argType's Default column from `defaultWorkbenchArgs`, so the table cannot drift
 * from the values the stories start with. Storybook quotes strings and prints numbers and
 * booleans plainly, which is what `JSON.stringify` gives, with `null` and compact objects.
 * Settings without a default, such as the optional theme tokens, are left as they are.
 */
function withDefaultValues(argTypes: Partial<ArgTypes<DiscussionArgs>>) {
  return Object.fromEntries(
    Object.entries(argTypes).map(([key, argType]) => {
      const value: unknown = Object.hasOwn(defaultWorkbenchArgs, key)
        ? defaultWorkbenchArgs[key as keyof WorkbenchArgs]
        : undefined;
      if (value === undefined) return [key, argType];
      const defaultValue = { summary: JSON.stringify(value) };
      return [key, { ...argType, table: { ...argType.table, defaultValue } }];
    }),
  );
}

/**
 * The types a discussion's stories add to the preview: `preview.type<DiscussionTypes>().meta`.
 * The mapped type flattens `DiscussionArgs`, whose interface parts have no index signature.
 * Each stories file calls `preview` itself, because Storybook's indexer reads the meta only
 * where `preview` is imported.
 */
export type DiscussionTypes = { args: { [Key in keyof DiscussionArgs]: DiscussionArgs[Key] } };

/**
 * The annotations every full discussion shares. A stories file spreads them into its own meta,
 * with a title.
 */
export const discussionMeta = {
  args: defaultWorkbenchArgs,
  decorators: [withHostBackground],
  argTypes: withDefaultValues({
    plainRoot: { control: false, table: { disable: true } },
    thread: { control: false, table: { disable: true } },
    theme: {
      name: "Preset",
      control: "select",
      options: ["light", "dark"],
      description:
        "Base palette: the library default in its light or dark side. The tokens below override it individually. A palette from the Palette toolbar replaces it with its own scheme.",
      table: { category: "Theme" },
    },
    ...themeTokenArgTypes,
    viewer: {
      name: "Viewer",
      control: "select",
      options: ["alice", "morgan", "guest"],
      table: { category: "Viewer" },
    },
    allowAnonymous: toggle("Guest posting", "Viewer"),
    locked: toggle("Locked discussion", "Viewer", "No new comments or replies."),
    width: {
      name: "Discussion width",
      control: "select",
      options: ["fluid", "320", "390", "640", "768"],
      description: "Host column width. The browser viewport stays Storybook's.",
      table: { category: "Presentation" },
    },
    showSignedInMark: toggle("Signed-in mark", "Presentation"),
    signedInMarkUrl: {
      name: "Signed-in mark image",
      control: "text",
      description: "An image URL to use in place of the check in a disc.",
      table: { category: "Presentation" },
    },
    profiles: {
      name: "Profiles",
      control: "inline-radio",
      options: ["all", "first", "none"],
      description: "Every profile an author has, the first the backend sends, or none.",
      table: { category: "Presentation" },
    },
    identityProviders: {
      name: "Identity providers",
      control: "object",
      description: 'A label and optional iconUrl, keyed by provider id such as "gitlab".',
      table: { category: "Presentation" },
    },
    showGeneratedTag: toggle("Generated tags", "Presentation"),
    showAuthorBadge: toggle("Author badge", "Presentation"),
    collapseLongComments: toggle(
      "Collapse long comments",
      "Presentation",
      "Cuts a tall comment short, with a fade and a Show more button.",
    ),
    collapsedCommentLines: numberControl(
      "Collapsed lines",
      "Presentation",
      1,
      "Lines kept in view; a comment collapses once it runs a quarter past them.",
    ),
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
    viewerCacheTimeMs: numberControl(
      "Viewer freshness (ms)",
      "Timing",
      0,
      "How long what the viewer may do is cached.",
    ),
    initialFailure: {
      name: "Failure",
      control: {
        type: "select",
        labels: Object.fromEntries(
          Object.entries(failurePresets).map(([key, { label }]) => [key, label]),
        ),
      },
      options: Object.keys(failurePresets),
      mapping: Object.fromEntries(
        Object.entries(failurePresets).map(([key, { failure }]) => [key, failure]),
      ),
      description: `The first matching request fails once, then the rest succeed. It arms once when the fixture is built: Reset data arms it again. ${rebuild}`,
      table: { category: "Simulation" },
    },
    holdRequests: toggle(
      "Hold requests",
      "Simulation",
      `Requests stay pending, so the loading states stay on screen. ${rebuild}`,
    ),
    crashOnRender: toggle(
      "Crash content",
      "Simulation",
      "A host component throws while rendering, to show the discussion's error boundary; Try again renders the same crashing component. Keeps the data: it does not rebuild the fixture.",
    ),
  }),
  render: function Render(args: DiscussionArgs, { globals }: StoryContext<DiscussionArgs>) {
    const [, updateArgs] = useArgs<WorkbenchArgs>();
    return (
      <DiscussionHarness
        {...resolveArgs(args, globalPalette(globals))}
        instanceId="default"
        onViewerChange={(viewer) => updateArgs({ viewer })}
        onEvent={observeDefault}
      />
    );
  },
};

/** What a play function receives, for the helpers in `interactions.ts` that stories share. */
export type PlayContext = StoryContext<DiscussionArgs>;
