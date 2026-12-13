import { getErrorMessage } from "@/react/ui/feedback/errorMessages";
import { alice } from "../fixture/data";
import { defaultWorkbenchArgs } from "../discussion/settings";
import { useFixtureLifetime } from "../fixture/useFixtureLifetime";
import { useLiveFixture } from "../fixture/liveFixtures";
import { useLayoutEffect, useState, type ReactNode } from "react";
import {
  ThreadSpoolProvider,
  type CommentView,
  type ThreadSpoolConfig,
} from "@icouldbreathe/thread-spool";
import { DiscussionProvider } from "@/react/client/context/DiscussionContext";
import { DiscussionInteractionProvider } from "@/react/ui/discussion/DiscussionInteractionContext";
import { noPostedReplies } from "@/react/ui/discussion/postedReplies";
import { useRootComments } from "@/react/client/hooks/useRootComments";
import type { CommentNode } from "@/core/models/commentTree";
import {
  createFixtureRuntime,
  smallFixtureDataset,
  type FixtureFailure,
  type FixtureSeed,
} from "../fixture/runtime";

/** The `ThreadSpoolConfig` settings that shape a thread. */
type ThreadConfig = Pick<
  ThreadSpoolConfig,
  | "maxReplyDepth"
  | "maxIndentationDepth"
  | "collapseLongComments"
  | "collapsedCommentLines"
  | "replyPreviewSize"
  | "replyFetchSize"
  | "replyRevealIncrement"
>;

interface Props {
  /** Receives the first root's view, and its node, which carries the reply preview. */
  children: (comment: CommentView, node: CommentNode) => ReactNode;
  viewer?: "alice" | "guest";
  allowAnonymous?: boolean;
  formHelp?: ThreadSpoolConfig["formHelp"];
  failure?: FixtureFailure;
  writeDelayMs?: number;
  /** Replaces parts of the single root without replies. Read once, when the fixture is created. */
  seed?: Partial<FixtureSeed>;
  /** Thread settings. Left out, the library defaults apply. */
  threadConfig?: ThreadConfig;
}

const { identityProviders } = defaultWorkbenchArgs;

/** Small connected-story fixture. Adapter data/requests remain owned by the existing runtime. */
export function ComponentFixture({
  children,
  viewer = "alice",
  allowAnonymous = true,
  formHelp,
  failure,
  writeDelayMs,
  seed,
  threadConfig,
}: Props) {
  const [runtime] = useState(() =>
    createFixtureRuntime({
      viewer,
      writeDelayMs,
      initialFailure: failure,
      seed: { ...smallFixtureDataset, ...seed },
    }),
  );
  useLayoutEffect(() => {
    runtime.configure({ viewer, writeDelayMs });
  }, [runtime, viewer, writeDelayMs]);
  useFixtureLifetime(runtime);
  useLiveFixture("component", runtime);
  return (
    <ThreadSpoolProvider
      adapter={runtime.adapter}
      session={{
        sessionKey: viewer,
        viewer:
          viewer === "alice"
            ? { displayName: alice.displayName, avatarUrl: alice.avatarUrl }
            : null,
        onSignIn: () => {},
      }}
      config={{ allowAnonymous, formHelp, identityProviders, ...threadConfig }}
    >
      <DiscussionProvider value={{ discussionId: "fixture", discussionOwnerId: "alice" }}>
        <DiscussionInteractionProvider
          value={{
            onCommentCreated: () => {},
            onHighlightShown: () => {},
            onHighlightEnd: () => {},
            highlightedCommentId: null,
            postedReplies: noPostedReplies,
            onCommentUpdated: () => {},
            onCommentDeleted: () => {},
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
  return node?.kind === "comment" ? children(node.view, node) : <p>No comments in fixture.</p>;
}
