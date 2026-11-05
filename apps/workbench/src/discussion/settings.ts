import type { ThreadSpoolConfig } from "@icouldbreathe/thread-spool";
import type { FixtureSeed, FixtureViewer } from "../fixture/runtime.ts";

export type WorkbenchArgs = Required<ThreadSpoolConfig> &
  FixtureSeed & {
    viewer: FixtureViewer;
    delayMs: number;
    includeRootTotal: boolean;
    theme: "light" | "night";
    width: "fluid" | "320" | "390" | "640" | "768";
    customAvatar: boolean;
    customClasses: boolean;
  };

export const defaultWorkbenchArgs: WorkbenchArgs = {
  rootCount: 24,
  replyCount: 45,
  nestedDepth: 5,
  mixedAuthors: true,
  deletedParent: true,
  viewer: "alice",
  delayMs: 40,
  includeRootTotal: true,
  theme: "light",
  width: "fluid",
  customAvatar: false,
  customClasses: false,
  allowAnonymous: true,
  commentsPerPage: 2,
  replyPreviewSize: 3,
  replyFetchSize: 15,
  replyRevealIncrement: 5,
  maxReplyDepth: null,
  maxIndentationDepth: 3,
  maxCommentLength: 2000,
  maxDisplayNameLength: 50,
  inputMimeType: "text/markdown",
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
