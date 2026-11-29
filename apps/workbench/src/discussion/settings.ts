import type { ThreadSpoolConfig } from "@icouldbreathe/thread-spool";
import type { FixtureSeed, FixtureViewer } from "../fixture/runtime.ts";

export type WorkbenchArgs = Required<ThreadSpoolConfig> &
  FixtureSeed & {
    viewer: FixtureViewer;
    delayMs: number;
    includeRootTotal: boolean;
    theme: "light" | "dark" | "night";
    width: "fluid" | "320" | "390" | "640" | "768";
    customAvatar: boolean;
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
  customAvatar: false,
  customClasses: false,
  rootCount: 24,
  replyCount: 45,
  nestedDepth: 5,
  mixedAuthors: true,
  deletedParent: true,
  includeRootTotal: true,
  commentsPerPage: 2,
  replyPreviewSize: 3,
  replyFetchSize: 15,
  replyRevealIncrement: 5,
  maxReplyDepth: null,
  maxIndentationDepth: 3,
  maxCommentLength: 2000,
  maxDisplayNameLength: 50,
  inputMimeType: "text/markdown",
  delayMs: 40,
  commentsStaleTimeMs: 30000,
  policyCacheTimeMs: 300000,
};

export type WorkbenchConfigArgs = Pick<WorkbenchArgs, keyof ThreadSpoolConfig>;

export function discussionConfig(args: WorkbenchConfigArgs): ThreadSpoolConfig {
  return {
    allowAnonymous: args.allowAnonymous,
    commentsPerPage: args.commentsPerPage,
    replyPreviewSize: args.replyPreviewSize,
    replyFetchSize: args.replyFetchSize,
    replyRevealIncrement: args.replyRevealIncrement,
    maxReplyDepth: args.maxReplyDepth,
    maxIndentationDepth: args.maxIndentationDepth,
    maxCommentLength: args.maxCommentLength,
    maxDisplayNameLength: args.maxDisplayNameLength,
    inputMimeType: args.inputMimeType,
    commentsStaleTimeMs: args.commentsStaleTimeMs,
    policyCacheTimeMs: args.policyCacheTimeMs,
  };
}
