import type { ThreadSpoolConfig } from "@icouldbreathe/thread-spool";
import { formHelpSamples } from "../fixture/formHelp";
import { defaultDelayMs, defaultFixtureSeed } from "../fixture/runtime";
import { popularProviders } from "../fixture/providers";
import type { FailureKey } from "../fixture/failurePresets";
import type { FixtureEvent, FixtureFailure, FixtureSeed, FixtureViewer } from "../fixture/runtime";
import type { DevtoolsPanelPosition } from "./QueryDevtools";

/**
 * Public theme-token overrides, in Controls panel order. One row per CSS custom
 * property: it drives the `token*` args, their Controls and the harness's scoped rule.
 */
export const themeTokens = [
  {
    arg: "tokenBackground",
    cssVar: "--thread-spool-background",
    name: "Background",
    control: "color",
    description: "Section surface. Left unset, the host page shows through.",
  },
  {
    arg: "tokenForeground",
    cssVar: "--thread-spool-foreground",
    name: "Foreground",
    control: "color",
  },
  {
    arg: "tokenMuted",
    cssVar: "--thread-spool-muted",
    name: "Muted",
    control: "color",
    description: "Left unset, derived from the background and foreground.",
  },
  {
    arg: "tokenBorder",
    cssVar: "--thread-spool-border",
    name: "Border",
    control: "color",
    description: "Left unset, derived from the background and foreground.",
  },
  {
    arg: "tokenSecondary",
    cssVar: "--thread-spool-secondary",
    name: "Grey text",
    control: "color",
    description: "Left unset, derived from the background and foreground.",
  },
  {
    arg: "tokenAccent",
    cssVar: "--thread-spool-accent",
    name: "Accent",
    control: "color",
  },
  {
    arg: "tokenError",
    cssVar: "--thread-spool-error",
    name: "Error",
    control: "color",
  },
  {
    arg: "tokenThreadLine",
    cssVar: "--thread-spool-thread-line",
    name: "Thread line",
    control: "color",
    description:
      "Drawn opaque; any alpha is ignored. Left unset, derived from the background and foreground.",
  },
  {
    arg: "tokenThreadLineActive",
    cssVar: "--thread-spool-thread-line-active",
    name: "Thread line hover",
    control: "color",
    description:
      "The line under the pointer. Drawn opaque; any alpha is ignored. Left unset, the accent.",
  },
  {
    arg: "tokenThreadLineWidth",
    cssVar: "--thread-spool-thread-line-width",
    name: "Thread line width",
    control: "text",
    description: "A length, for example 2px or 3px. Left unset, 2px.",
  },
  {
    arg: "tokenThreadLineRadius",
    cssVar: "--thread-spool-thread-line-radius",
    name: "Thread line radius",
    control: "text",
    description: "How far the elbow bends, for example 10px or 0. Left unset, 10px.",
  },
  {
    arg: "tokenAvatarRadius",
    cssVar: "--thread-spool-avatar-radius",
    name: "Avatar radius",
    control: "text",
    description: "Any border-radius value, for example 30%, 10px or 50%.",
  },
  {
    arg: "tokenAvatarSize",
    cssVar: "--thread-spool-avatar-size",
    name: "Avatar size",
    control: "text",
    description: "A length from 20px to 48px. The thread lines follow it. Left unset, 32px.",
  },
  {
    arg: "tokenContrast",
    cssVar: "--thread-spool-contrast",
    name: "Contrast",
    control: { type: "range", min: 0.5, max: 2, step: 0.05 },
    description:
      "Strength of the derived quiet colours: surfaces, borders, lines. Text is not scaled. Left unset, 1.",
  },
  {
    arg: "tokenContentWidth",
    cssVar: "--thread-spool-content-width",
    name: "Content width",
    control: "text",
    description: "Widest comment text and inline forms, for example 66ch, 40rem or 100%.",
  },
] as const satisfies readonly {
  arg: `token${string}`;
  cssVar: `--thread-spool-${string}`;
  name: string;
  control: "color" | "text" | { type: "range"; min: number; max: number; step: number };
  description?: string;
}[];

type ThemeTokenArg = (typeof themeTokens)[number]["arg"];
/** Optional strings, except the contrast multiplier. Undefined uses the preset. */
type ThemeTokenArgs = Partial<Record<Exclude<ThemeTokenArg, "tokenContrast">, string>> & {
  tokenContrast?: number;
};

/** The CSS custom properties, by name, of the theme-token values that are set. */
export function themeTokenProperties(values: ThemeTokenArgs): Record<string, string> {
  return Object.fromEntries(
    themeTokens.flatMap(({ arg, cssVar }) => {
      const value = values[arg];
      return value === undefined || value === "" ? [] : [[cssVar, String(value)]];
    }),
  );
}

/** Args whose change rebuilds the fixture data; the Controls say so in their descriptions. */
export const dataSetupKeys = [
  "dataset",
  "rootCount",
  "replyCount",
  "nestedDepth",
  "mixedAuthors",
  "deletedParent",
  "includeRootTotal",
] as const satisfies readonly (keyof FixtureSeed | "includeRootTotal")[];
export type DataSetupKey = (typeof dataSetupKeys)[number];
/**
 * The data setup args that shape the generated dataset alone. Their controls show for it only,
 * and Storybook leaves an arg out of a story while its control is hidden, so `resolveArgs`
 * fills them from the defaults.
 */
export const generatedDataKeys = [
  "rootCount",
  "replyCount",
  "nestedDepth",
  "mixedAuthors",
  "deletedParent",
] as const satisfies readonly DataSetupKey[];

/** Every `ThreadSpoolConfig` key. Leaving one out is a type error in `discussionConfig`. */
export const configKeys = [
  "allowAnonymous",
  "showSignedInMark",
  "signedInMarkUrl",
  "profiles",
  "identityProviders",
  "showGeneratedTag",
  "showAuthorBadge",
  "collapseLongComments",
  "collapsedCommentLines",
  "defaultAuthenticatedAvatarUrl",
  "defaultGuestAvatarUrl",
  "sortOptions",
  "commentsPerPage",
  "replyPreviewSize",
  "replyFetchSize",
  "replyRevealIncrement",
  "maxReplyDepth",
  "maxIndentationDepth",
  "maxCommentLength",
  "maxDisplayNameLength",
  "inputMimeType",
  "formHelp",
  "commentsStaleTimeMs",
  "policyCacheTimeMs",
] as const satisfies readonly (keyof ThreadSpoolConfig)[];

export function pick<T, K extends keyof T>(source: T, keys: readonly K[]): Pick<T, K> {
  return Object.fromEntries(keys.map((key) => [key, source[key]])) as Pick<T, K>;
}

export type WorkbenchArgs = Required<Omit<ThreadSpoolConfig, "formHelp">> &
  FixtureSeed & {
    /** The sample in the forms' help; "off" leaves the setting out. */
    formHelp: "off" | keyof typeof formHelpSamples;
    viewer: FixtureViewer;
    delayMs: number;
    includeRootTotal: boolean;
    theme: "light" | "dark";
    width: "fluid" | "320" | "390" | "640" | "768";
    customClasses: boolean;
    /** The discussion takes no new comments. */
    locked: boolean;
    /** Requests stay pending. */
    holdRequests: boolean;
    /** A host component throws while rendering. */
    crashOnRender: boolean;
    /**
     * The failure to arm once. Storybook maps a `FailureKey` to its `FixtureFailure` before
     * render; `resolveArgs` accepts either so the type stays honest.
     */
    initialFailure: FailureKey | FixtureFailure | undefined;
  } & ThemeTokenArgs;

/**
 * The key order below is also the Controls panel order: Storybook groups and orders
 * controls by the order of the story's args, so keep related settings together
 * (theme, viewer, presentation, data, pagination, limits, timing, simulation).
 */
export const defaultWorkbenchArgs: WorkbenchArgs = {
  theme: "light",
  viewer: "alice",
  allowAnonymous: true,
  width: "fluid",
  showSignedInMark: true,
  signedInMarkUrl: null,
  profiles: "all",
  // Every provider the datasets use, with its logo, except the edge cases' `example-sso`.
  identityProviders: pick(popularProviders, ["github", "gitlab"]),
  showGeneratedTag: true,
  showAuthorBadge: true,
  collapseLongComments: true,
  collapsedCommentLines: 14,
  defaultAuthenticatedAvatarUrl: null,
  defaultGuestAvatarUrl: null,
  customClasses: false,
  // The workbench starts on the realistic discussion; the fixture's own default is generated.
  dataset: "realistic",
  rootCount: defaultFixtureSeed.rootCount,
  replyCount: defaultFixtureSeed.replyCount,
  nestedDepth: defaultFixtureSeed.nestedDepth,
  mixedAuthors: defaultFixtureSeed.mixedAuthors,
  deletedParent: defaultFixtureSeed.deletedParent,
  includeRootTotal: true,
  sortOptions: [
    { value: "newest", label: "Newest" },
    { value: "oldest", label: "Oldest" },
  ],
  commentsPerPage: 5,
  replyPreviewSize: 3,
  replyFetchSize: 15,
  replyRevealIncrement: 5,
  maxReplyDepth: null,
  maxIndentationDepth: 3,
  maxCommentLength: 2000,
  maxDisplayNameLength: 30,
  inputMimeType: "text/markdown",
  formHelp: "off",
  delayMs: defaultDelayMs,
  commentsStaleTimeMs: 30000,
  policyCacheTimeMs: 300000,
  initialFailure: "none",
  locked: false,
  holdRequests: false,
  crashOnRender: false,
};

export type WorkbenchConfigArgs = Pick<WorkbenchArgs, keyof ThreadSpoolConfig>;

export type DiscussionArgs = WorkbenchArgs;

/** What the harness takes: the toolbar's palette is already merged in and the failure is resolved. */
export type ResolvedArgs = Omit<DiscussionArgs, "initialFailure"> & {
  initialFailure?: FixtureFailure;
};

export type HarnessProps = ResolvedArgs & {
  instanceId: string;
  /** Leaves out the heading, the Reset data command and the Query Devtools. */
  bare?: boolean;
  devtoolsPanelPosition?: DevtoolsPanelPosition;
  onViewerChange(viewer: FixtureViewer): void;
  /** Stable observer for this runtime lifetime. */
  onEvent?(event: FixtureEvent): void;
};

export function discussionConfig(args: WorkbenchConfigArgs): ThreadSpoolConfig {
  const config: WorkbenchConfigArgs = pick(args, configKeys);
  return {
    ...config,
    formHelp: args.formHelp === "off" ? undefined : formHelpSamples[args.formHelp],
  };
}
