import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { ThreadSpoolProvider, type CommentView } from "@icouldbreathe/thread-spool";
import {
  CommentActionProvider,
  type ActiveAction,
} from "../../../../packages/thread-spool/src/react/client/context/CommentActionContext";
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
  const [activeAction, setActiveAction] = useState<ActiveAction>(null);
  const lease = useRef({ attachments: 0 });
  useLayoutEffect(() => {
    runtime.configure({ viewer });
    runtime.armFailure(failure ?? null);
  }, [runtime, viewer, failure]);
  useEffect(() => {
    const lifetime = lease.current;
    lifetime.attachments++;
    return () => {
      lifetime.attachments--;
      queueMicrotask(() => {
        if (lifetime.attachments === 0) runtime.dispose();
      });
    };
  }, [runtime]);
  return (
    <ThreadSpoolProvider
      adapter={runtime.adapter}
      sessionKey={viewer}
      viewer={viewer === "alice" ? { displayName: "Alice" } : null}
      config={{ allowAnonymous }}
      onSignIn={() => {}}
    >
      <CommentActionProvider
        value={{
          discussionId: "fixture",
          discussionAuthorIdentity: { provider: "github", id: "alice" },
          onNewComment: () => {},
          activeAction,
          setActiveAction,
          highlightedCommentId: null,
        }}
      >
        <FixtureComment runtime={runtime} writeDelayMs={writeDelayMs}>
          {children}
        </FixtureComment>
      </CommentActionProvider>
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
  const { data } = useRootComments("newest", 1);
  const node = data?.items[0];
  const ready = node?.kind === "comment";
  useEffect(() => {
    if (ready) runtime.configure({ delayMs: writeDelayMs });
  }, [runtime, ready, writeDelayMs]);
  if (!data) return <p role="status">Loading fixture…</p>;
  return node?.kind === "comment" ? children(node.view) : <p>No comments in fixture.</p>;
}
