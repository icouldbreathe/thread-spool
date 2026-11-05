import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ThreadSpool, ThreadSpoolProvider } from "@icouldbreathe/thread-spool";
import {
  createFixtureRuntime,
  type FixtureEvent,
  type FixtureFailure,
  type FixtureViewer,
} from "../fixture/runtime.ts";
import { fixtureAvatar } from "../fixture/data.ts";
import { discussionConfig, type WorkbenchArgs } from "./settings";
import { HostAvatar } from "./customization";
import { QueryDevtools } from "./QueryDevtools";
import { FixtureCommands } from "./FixtureCommands";

type HarnessProps = WorkbenchArgs & {
  instanceId: string;
  initialFailure?: FixtureFailure;
  holdRequests?: boolean;
  onViewerChange(viewer: FixtureViewer): void;
  /** Stable observer for this runtime lifetime. */
  onEvent?(event: FixtureEvent): void;
};

const hostClasses = {
  root: "consumer-root-override",
  comment: "consumer-comment-override",
  form: "consumer-form-override",
  reply: "consumer-reply-override",
};

export function DiscussionHarness(props: HarnessProps) {
  const [generation, setGeneration] = useState(0);
  const seedKey = JSON.stringify([
    props.instanceId,
    props.rootCount,
    props.replyCount,
    props.nestedDepth,
    props.mixedAuthors,
    props.deletedParent,
    props.includeRootTotal,
    props.initialFailure?.target,
    props.initialFailure?.kind,
    props.initialFailure?.userMessage,
    props.holdRequests,
    generation,
  ]);
  return (
    <FixtureGeneration
      key={seedKey}
      {...props}
      onReset={() => setGeneration((value) => value + 1)}
    />
  );
}

function FixtureGeneration(props: HarnessProps & { onReset(): void }) {
  const lease = useRef({ attachments: 0 });
  const [runtime] = useState(() => {
    const fixture = createFixtureRuntime({
      seed: {
        rootCount: props.rootCount,
        replyCount: props.replyCount,
        nestedDepth: props.nestedDepth,
        mixedAuthors: props.mixedAuthors,
        deletedParent: props.deletedParent,
      },
      viewer: props.viewer,
      delayMs: props.delayMs,
      holdRequests: props.holdRequests,
      includeRootTotal: props.includeRootTotal,
      onEvent: props.onEvent,
    });
    return fixture;
  });
  const [session, setSession] = useState({ viewer: props.viewer, version: 0 });
  if (session.viewer !== props.viewer)
    setSession({ viewer: props.viewer, version: session.version + 1 });

  const failureTarget = props.initialFailure?.target;
  const failureKind = props.initialFailure?.kind;
  const failureMessage = props.initialFailure?.userMessage;
  useLayoutEffect(() => {
    // Strict Mode cancels initial reads during effect replay. Rearm before
    // subscriptions restart so the story still exercises a completed failure.
    if (failureTarget && failureKind)
      runtime.armFailure({ target: failureTarget, kind: failureKind, userMessage: failureMessage });
  }, [runtime, failureTarget, failureKind, failureMessage]);

  useLayoutEffect(() => {
    runtime.configure({ viewer: props.viewer, delayMs: props.delayMs });
  }, [runtime, props.viewer, props.delayMs]);

  useEffect(() => {
    const lifetime = lease.current;
    lifetime.attachments++;
    return () => {
      lifetime.attachments--;
      // Effect replay reattaches synchronously. A real unmount disposes before
      // timers can complete old operations or deliver events to the observer.
      queueMicrotask(() => {
        if (lifetime.attachments === 0) runtime.dispose();
      });
    };
  }, [runtime]);

  const themeClass = props.theme === "night" ? "consumer-night" : "";
  const rootClass = [themeClass, props.customClasses ? hostClasses.root : ""]
    .filter(Boolean)
    .join(" ");

  return (
    <article className="workbench-instance" data-fixture={props.instanceId}>
      <header className="workbench-heading">
        <h1>Thread Spool</h1>
        <span>
          {props.instanceId === "default" ? "Discussion preview" : "Independent discussion"}
        </span>
      </header>
      <FixtureCommands onReset={props.onReset} />
      <div
        className="workbench-discussion"
        style={{ maxWidth: props.width === "fluid" ? undefined : props.width + "px" }}
      >
        <ThreadSpoolProvider
          adapter={runtime.adapter}
          sessionKey={session.viewer + "-" + session.version}
          viewer={
            props.viewer === "alice"
              ? { displayName: "Alice (Author)", avatarUrl: fixtureAvatar }
              : null
          }
          onSignIn={() => props.onViewerChange("alice")}
          onSignOut={() => props.onViewerChange("guest")}
          config={discussionConfig(props)}
        >
          <ThreadSpool
            discussionId={props.instanceId + "-fixture"}
            discussionAuthorIdentity={{ provider: "github", id: "alice" }}
            classNames={{ ...(props.customClasses ? hostClasses : {}), root: rootClass }}
            components={props.customAvatar ? { Avatar: HostAvatar } : undefined}
          />
          <QueryDevtools right={props.instanceId !== "default"} />
        </ThreadSpoolProvider>
      </div>
    </article>
  );
}
