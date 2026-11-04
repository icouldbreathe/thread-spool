import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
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

type HarnessProps = WorkbenchArgs & {
  instanceId: string;
  onViewerChange(viewer: FixtureViewer): void;
  /** Stable observer for this runtime lifetime. */
  onEvent?(event: FixtureEvent): void;
  children?: ReactNode;
};

const hostClasses = {
  root: "consumer-root-override",
  comment: "consumer-comment-override",
  form: "consumer-form-override",
  reply: "consumer-reply-override",
};

const failureTargets = [
  { target: "getRootComments", label: "Root read" },
  { target: "getReplies", label: "Reply read" },
  { target: "continuation", label: "Reply continuation" },
  { target: "getViewerCommentPolicy", label: "Viewer policy" },
  { target: "create", label: "Create" },
  { target: "update", label: "Update" },
  { target: "delete", label: "Delete" },
] satisfies { target: FixtureFailure["target"]; label: string }[];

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
  const [runtime] = useState(() =>
    createFixtureRuntime({
      seed: {
        rootCount: props.rootCount,
        replyCount: props.replyCount,
        nestedDepth: props.nestedDepth,
        mixedAuthors: props.mixedAuthors,
        deletedParent: props.deletedParent,
      },
      viewer: props.viewer,
      delayMs: props.delayMs,
      includeRootTotal: props.includeRootTotal,
      onEvent: props.onEvent,
    }),
  );
  const [session, setSession] = useState({ viewer: props.viewer, version: 0 });
  if (session.viewer !== props.viewer)
    setSession({ viewer: props.viewer, version: session.version + 1 });
  const snapshot = useSyncExternalStore(
    runtime.subscribe,
    runtime.getSnapshot,
    runtime.getSnapshot,
  );
  const [target, setTarget] = useState<FixtureFailure["target"]>("getRootComments");
  const [kind, setKind] = useState<FixtureFailure["kind"]>("default");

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
      {props.children}
      <div className="workbench-commands" role="group" aria-label="Fixture commands">
        <button type="button" onClick={props.onReset}>
          Reset data
        </button>
        <label>
          Failure target
          <select
            aria-label="Failure target"
            value={target}
            onChange={(event) => {
              const choice = failureTargets.find((entry) => entry.target === event.target.value);
              if (choice) setTarget(choice.target);
            }}
          >
            {failureTargets.map((entry) => (
              <option key={entry.target} value={entry.target}>
                {entry.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Failure kind
          <select
            aria-label="Failure kind"
            value={kind}
            onChange={(event) =>
              setKind(event.target.value === "unavailable" ? "unavailable" : "default")
            }
          >
            <option value="default">Operation default</option>
            <option value="unavailable">Unavailable</option>
          </select>
        </label>
        <button type="button" onClick={() => runtime.armFailure({ target, kind })}>
          Arm failure
        </button>
        <button
          type="button"
          disabled={!snapshot.armedFailure}
          onClick={() => runtime.armFailure(null)}
        >
          Clear armed failure
        </button>
        <button type="button" onClick={() => runtime.clearJournal()}>
          Clear fixture journal
        </button>
        <output role="status">
          {snapshot.armedFailure
            ? "Armed: " +
              failureTargets.find((entry) => entry.target === snapshot.armedFailure?.target)
                ?.label +
              " (" +
              snapshot.armedFailure.kind +
              ")"
            : "No failure armed"}
        </output>
      </div>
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
