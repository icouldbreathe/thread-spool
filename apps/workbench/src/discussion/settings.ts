import type { ThreadSpoolConfig } from "@icouldbreathe/thread-spool";
import { formHelpSamples } from "../fixture/formHelp";
import { defaultDelayMs, defaultFixtureSeed } from "../fixture/runtime";
import type { FixtureEvent, FixtureFailure, FixtureSeed, FixtureViewer } from "../fixture/runtime";
import type { DevtoolsPanelPosition } from "./QueryDevtools";
import type { PaletteKey } from "./stories/themes";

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
    arg: "tokenAvatarRadius",
    cssVar: "--thread-spool-avatar-radius",
    name: "Avatar radius",
    control: "text",
    description: "Any border-radius value, for example 30%, 10px or 50%.",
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

/** Args whose change rebuilds the fixture data; the Controls say so in their descriptions. */
export const dataSetupKeys = [
  "rootCount",
  "replyCount",
  "nestedDepth",
  "mixedAuthors",
  "deletedParent",
  "includeRootTotal",
] as const satisfies readonly (keyof FixtureSeed | "includeRootTotal")[];
export type DataSetupKey = (typeof dataSetupKeys)[number];

/** Every `ThreadSpoolConfig` key. Leaving one out is a type error in `discussionConfig`. */
export const configKeys = [
  "allowAnonymous",
  "showProviderBadge",
  "identityProviders",
  "showHandle",
  "showAuthorBadge",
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

/**
 * The named failures of the Failure control, by the key a story or a URL sets. Each fails
 * its first matching request once; `kind: "default"` is the target's own plain failure.
 */
export const failurePresets = {
  none: { label: "None", failure: undefined },
  loadingComments: {
    label: "Loading comments",
    failure: { target: "getRootComments", kind: "default" },
  },
  loadingReplies: {
    label: "Loading replies",
    failure: { target: "getReplies", kind: "default" },
  },
  replyContinuation: {
    label: "Reply continuation",
    failure: { target: "continuation", kind: "default" },
  },
  posting: { label: "Posting", failure: { target: "create", kind: "invalid-input" } },
  signInRequired: {
    label: "Sign-in required",
    failure: { target: "create", kind: "unauthenticated" },
  },
  rateLimited: { label: "Rate-limited", failure: { target: "create", kind: "rate-limited" } },
  unknownError: { label: "Unknown error", failure: { target: "create", kind: "unknown" } },
  customMessage: {
    label: "Custom message",
    failure: {
      target: "create",
      kind: "invalid-input",
      userMessage: "Choose a different display name before posting.",
    },
  },
  editing: { label: "Editing", failure: { target: "update", kind: "forbidden" } },
  missingComment: {
    label: "Missing comment",
    failure: { target: "update", kind: "not-found" },
  },
  deleting: { label: "Deleting", failure: { target: "delete", kind: "unavailable" } },
  viewerPolicy: {
    label: "Viewer policy",
    failure: { target: "getViewerCommentPolicy", kind: "forbidden" },
  },
} as const satisfies Record<string, { label: string; failure: FixtureFailure | undefined }>;
export type FailureKey = keyof typeof failurePresets;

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
    /** A key of the palette table, or "none" for the Preset and tokens alone. */
    palette: PaletteKey | "none";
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
  palette: "none",
  theme: "light",
  viewer: "alice",
  allowAnonymous: true,
  width: "fluid",
  showProviderBadge: true,
  identityProviders: {},
  showHandle: true,
  showAuthorBadge: true,
  defaultAuthenticatedAvatarUrl: null,
  defaultGuestAvatarUrl: null,
  customClasses: false,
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
  commentsPerPage: 2,
  replyPreviewSize: 3,
  replyFetchSize: 15,
  replyRevealIncrement: 5,
  maxReplyDepth: null,
  maxIndentationDepth: 3,
  maxCommentLength: 2000,
  maxDisplayNameLength: 50,
  inputMimeType: "text/markdown",
  formHelp: "off",
  delayMs: defaultDelayMs,
  commentsStaleTimeMs: 30000,
  policyCacheTimeMs: 300000,
  initialFailure: "none",
  holdRequests: false,
  crashOnRender: false,
};

export type WorkbenchConfigArgs = Pick<WorkbenchArgs, keyof ThreadSpoolConfig>;

export type DiscussionArgs = WorkbenchArgs;

/** What the harness takes: the palette is already merged in and the failure is resolved. */
export type ResolvedArgs = Omit<DiscussionArgs, "initialFailure" | "palette"> & {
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
