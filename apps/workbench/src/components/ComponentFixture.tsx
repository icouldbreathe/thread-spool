import { getErrorMessage } from "../../../../packages/thread-spool/src/react/ui/feedback/errorMessages";
import { useFixtureLifetime } from "../fixture/useFixtureLifetime";
import { useEffect, useLayoutEffect, useState, type ReactNode } from "react";
import {
  ThreadSpoolProvider,
  type CommentView,
  type ThreadSpoolConfig,
} from "@icouldbreathe/thread-spool";
import { DiscussionProvider } from "../../../../packages/thread-spool/src/react/client/context/DiscussionContext";
import { DiscussionInteractionProvider } from "../../../../packages/thread-spool/src/react/ui/discussion/DiscussionInteractionContext";
import { useRootComments } from "../../../../packages/thread-spool/src/react/client/hooks/useRootComments";
import { useViewerCommentPolicy } from "../../../../packages/thread-spool/src/react/client/hooks/useViewerCommentPolicy";
import { createFixtureRuntime, type FixtureFailure, type FixtureRuntime } from "../fixture/runtime";

interface Props {
  children: (comment: CommentView) => ReactNode;
  viewer?: "alice" | "guest";
  allowAnonymous?: boolean;
  formHelp?: ThreadSpoolConfig["formHelp"];
  failure?: FixtureFailure;
  writeDelayMs?: number;
}

/** Small connected-story fixture. Adapter data/requests remain owned by the existing runtime. */
export function ComponentFixture({
  children,
  viewer = "alice",
  allowAnonymous = true,
  formHelp,
  failure,
  writeDelayMs = 40,
}: Props) {
  const [runtime] = useState(() =>
    createFixtureRuntime({
      viewer,
      seed: { rootCount: 1, replyCount: 0, nestedDepth: 0, deletedParent: false },
    }),
  );
  useLayoutEffect(() => {
    runtime.configure({ viewer });
    runtime.armFailure(failure ?? null);
  }, [runtime, viewer, failure]);
  useFixtureLifetime(runtime);
  return (
    <ThreadSpoolProvider
      adapter={runtime.adapter}
      session={{
        sessionKey: viewer,
        viewer: viewer === "alice" ? { displayName: "Alice" } : null,
        onSignIn: () => {},
      }}
      config={{ allowAnonymous, formHelp }}
    >
      <DiscussionProvider
        value={{ discussionId: "fixture", discussionOwner: { provider: "github", id: "alice" } }}
      >
        <DiscussionInteractionProvider
          value={{
            onCommentCreated: () => {},
            onHighlightShown: () => {},
            highlightedCommentId: null,
          }}
        >
          <FixtureComment runtime={runtime} writeDelayMs={writeDelayMs}>
            {children}
          </FixtureComment>
        </DiscussionInteractionProvider>
      </DiscussionProvider>
    </ThreadSpoolProvider>
  );
}

function FixtureComment({
  children,
  runtime,
  writeDelayMs,
}: {
  children: Props["children"];
  runtime: FixtureRuntime;
  writeDelayMs: number;
}) {
  const { data, error, isError } = useRootComments("newest", 1);
  const node = data?.items[0];
  // A card asks for the viewer policy only once it is drawn. Slow the runtime after
  // that read too, or a slow-write story also holds back the Edit and Delete buttons.
  const { data: policy } = useViewerCommentPolicy();
  const ready = node?.kind === "comment" && policy !== undefined;
  useEffect(() => {
    if (ready) runtime.configure({ delayMs: writeDelayMs });
  }, [runtime, ready, writeDelayMs]);
  if (isError) return <p role="alert">{getErrorMessage(error, "Failed to load fixture.")}</p>;
  if (!data) return <p role="status">Loading fixture…</p>;
  if (node?.kind === "tombstone") return <p>Deleted comment in fixture.</p>;
  return node?.kind === "comment" ? children(node.view) : <p>No comments in fixture.</p>;
}
