import type { ThreadSpoolConfig } from "@icouldbreathe/thread-spool";
import { formHelpSamples } from "../fixture/formHelp.ts";
import { defaultDelayMs, defaultFixtureSeed } from "../fixture/runtime.ts";
import type { FixtureSeed, FixtureViewer } from "../fixture/runtime.ts";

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
    /** Public theme-token overrides for this instance; undefined uses the preset. */
    tokenBackground?: string;
    tokenForeground?: string;
    tokenMuted?: string;
    tokenBorder?: string;
    tokenSecondary?: string;
    tokenAccent?: string;
    tokenError?: string;
    tokenAvatarRadius?: string;
    tokenContentWidth?: string;
    tokenContrast?: number;
  };

/**
 * The key order below is also the Controls panel order: Storybook groups and orders
 * controls by the order of the story's args, so keep related settings together
 * (theme, viewer, presentation, data, pagination, limits, timing).
 */
export const defaultWorkbenchArgs: WorkbenchArgs = {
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
};

export type WorkbenchConfigArgs = Pick<WorkbenchArgs, keyof ThreadSpoolConfig>;

export function discussionConfig(args: WorkbenchConfigArgs): ThreadSpoolConfig {
  return {
    allowAnonymous: args.allowAnonymous,
    showProviderBadge: args.showProviderBadge,
    identityProviders: args.identityProviders,
    showHandle: args.showHandle,
    showAuthorBadge: args.showAuthorBadge,
    defaultAuthenticatedAvatarUrl: args.defaultAuthenticatedAvatarUrl,
    defaultGuestAvatarUrl: args.defaultGuestAvatarUrl,
    sortOptions: args.sortOptions,
    commentsPerPage: args.commentsPerPage,
    replyPreviewSize: args.replyPreviewSize,
    replyFetchSize: args.replyFetchSize,
    replyRevealIncrement: args.replyRevealIncrement,
    maxReplyDepth: args.maxReplyDepth,
    maxIndentationDepth: args.maxIndentationDepth,
    maxCommentLength: args.maxCommentLength,
    maxDisplayNameLength: args.maxDisplayNameLength,
    inputMimeType: args.inputMimeType,
    formHelp: args.formHelp === "off" ? undefined : formHelpSamples[args.formHelp],
    commentsStaleTimeMs: args.commentsStaleTimeMs,
    policyCacheTimeMs: args.policyCacheTimeMs,
  };
}
