import type { FixtureFailure } from "./runtime.ts";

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
