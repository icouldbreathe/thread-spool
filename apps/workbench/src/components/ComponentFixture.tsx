import { getErrorMessage } from "../../../../packages/thread-spool/src/react/ui/feedback/errorMessages";
import { useFixtureLifetime } from "../fixture/useFixtureLifetime";
import { useLayoutEffect, useState, type ReactNode } from "react";
import {
  ThreadSpoolProvider,
  type CommentView,
  type ThreadSpoolConfig,
} from "@icouldbreathe/thread-spool";
import { DiscussionProvider } from "../../../../packages/thread-spool/src/react/client/context/DiscussionContext";
import { DiscussionInteractionProvider } from "../../../../packages/thread-spool/src/react/ui/discussion/DiscussionInteractionContext";
import { useRootComments } from "../../../../packages/thread-spool/src/react/client/hooks/useRootComments";
import { createFixtureRuntime, smallFixtureDataset, type FixtureFailure } from "../fixture/runtime";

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
  writeDelayMs,
}: Props) {
  const [runtime] = useState(() =>
    createFixtureRuntime({
      viewer,
      writeDelayMs,
      initialFailure: failure,
      seed: smallFixtureDataset,
    }),
  );
  useLayoutEffect(() => {
    runtime.configure({ viewer, writeDelayMs });
  }, [runtime, viewer, writeDelayMs]);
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
          <FixtureComment>{children}</FixtureComment>
        </DiscussionInteractionProvider>
      </DiscussionProvider>
    </ThreadSpoolProvider>
  );
}

function FixtureComment({ children }: { children: Props["children"] }) {
  const { data, error, isError } = useRootComments("newest", 1);
  const node = data?.items[0];
  if (isError) return <p role="alert">{getErrorMessage(error, "Failed to load fixture.")}</p>;
  if (!data) return <p role="status">Loading fixture…</p>;
  if (node?.kind === "tombstone") return <p>Deleted comment in fixture.</p>;
  return node?.kind === "comment" ? children(node.view) : <p>No comments in fixture.</p>;
}
