import { getErrorMessage } from "../../../../packages/thread-spool/src/react/ui/feedback/errorMessages";
import { useFixtureLifetime } from "../fixture/useFixtureLifetime";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { ThreadSpoolProvider, type CommentView } from "@icouldbreathe/thread-spool";
import { DiscussionProvider } from "../../../../packages/thread-spool/src/react/client/context/DiscussionContext";
import {
  DiscussionInteractionProvider,
  type ActiveInlineForm,
} from "../../../../packages/thread-spool/src/react/ui/discussion/DiscussionInteractionContext";
import { useRootComments } from "../../../../packages/thread-spool/src/react/client/hooks/useRootComments";
import { createFixtureRuntime, type FixtureFailure, type FixtureRuntime } from "../fixture/runtime";

interface Props {
  children: (comment: CommentView) => ReactNode;
  viewer?: "alice" | "guest";
  allowAnonymous?: boolean;
  failure?: FixtureFailure;
  writeDelayMs?: number;
}

/** Small connected-story fixture. Adapter data/requests remain owned by the existing runtime. */
export function ComponentFixture({
  children,
  viewer = "alice",
  allowAnonymous = true,
  failure,
  writeDelayMs = 40,
}: Props) {
  const [runtime] = useState(() =>
    createFixtureRuntime({
      viewer,
      seed: { rootCount: 1, replyCount: 0, nestedDepth: 0, deletedParent: false },
    }),
  );
  const [activeInlineForm, setActiveInlineForm] = useState<ActiveInlineForm>(null);
  const nextFormInstanceId = useRef(0);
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
      config={{ allowAnonymous }}
    >
      <DiscussionProvider
        value={{ discussionId: "fixture", discussionOwner: { provider: "github", id: "alice" } }}
      >
        <DiscussionInteractionProvider
          value={{
            activeInlineForm,
            openReply: (commentId) => {
              const instanceId = ++nextFormInstanceId.current;
              setActiveInlineForm({ type: "reply", commentId, instanceId });
            },
            openEdit: (commentId) => {
              const instanceId = ++nextFormInstanceId.current;
              setActiveInlineForm({ type: "edit", commentId, instanceId });
            },
            closeInlineForm: (expected) =>
              setActiveInlineForm((current) => (current === expected ? null : current)),
            onCommentCreated: () => {},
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
  const ready = node?.kind === "comment";
  useEffect(() => {
    if (ready) runtime.configure({ delayMs: writeDelayMs });
  }, [runtime, ready, writeDelayMs]);
  if (isError) return <p role="alert">{getErrorMessage(error, "Failed to load fixture.")}</p>;
  if (!data) return <p role="status">Loading fixture…</p>;
  if (node?.kind === "tombstone") return <p>Deleted comment in fixture.</p>;
  return node?.kind === "comment" ? children(node.view) : <p>No comments in fixture.</p>;
}
