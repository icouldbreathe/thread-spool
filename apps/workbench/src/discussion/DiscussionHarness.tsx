import { useFixtureLifetime } from "../fixture/useFixtureLifetime";
import { useLayoutEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { ThreadSpool, ThreadSpoolProvider } from "@icouldbreathe/thread-spool";
import {
  createFixtureRuntime,
  type FixtureEvent,
  type FixtureFailure,
  type FixtureViewer,
} from "../fixture/runtime.ts";
import { fixtureAvatar } from "../fixture/data.ts";
import { discussionConfig, type WorkbenchArgs } from "./settings";
import { CrashingContent } from "./customization";
import { QueryDevtools, type DevtoolsPanelPosition } from "./QueryDevtools";
import { FixtureCommands } from "./FixtureCommands";

type HarnessProps = WorkbenchArgs & {
  instanceId: string;
  initialFailure?: FixtureFailure;
  holdRequests?: boolean;
  crashOnRender?: boolean;
  devtoolsPanelPosition?: DevtoolsPanelPosition;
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

function WorkbenchInstance({
  instanceId,
  width,
  devtoolsPanelPosition,
  onReset,
  children,
}: {
  instanceId: string;
  width: WorkbenchArgs["width"];
  devtoolsPanelPosition?: DevtoolsPanelPosition;
  onReset(): void;
  children: ReactNode;
}) {
  return (
    <article className="workbench-instance" data-fixture={instanceId}>
      <header className="workbench-heading">
        <h1>Thread Spool</h1>
        <span>{instanceId === "default" ? "Discussion preview" : "Independent discussion"}</span>
      </header>
      <FixtureCommands onReset={onReset} />
      <div
        className="workbench-discussion"
        style={{ maxWidth: width === "fluid" ? undefined : width + "px" }}
      >
        {children}
      </div>
      <div className="workbench-devtools">
        <QueryDevtools panelPosition={devtoolsPanelPosition} />
      </div>
    </article>
  );
}

function FixtureGeneration(props: HarnessProps & { onReset(): void }) {
  // Creation is inert until the first adapter call, so StrictMode's discarded
  // initializer cannot leave a live controller, timer or subscription behind.
  const [runtime] = useState(() => {
    const runtime = createFixtureRuntime({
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
    const policyFailure = props.initialFailure;
    if (policyFailure?.target === "getViewerCommentPolicy") {
      const readPolicy = runtime.adapter.getViewerCommentPolicy;
      let completed = false;
      runtime.adapter.getViewerCommentPolicy = async (signal) => {
        // Cards mount after root loading, so their StrictMode replay happens
        // after the harness's layout effects. Keep setup armed until a read settles.
        if (!completed) runtime.armFailure(policyFailure);
        try {
          return await readPolicy(signal);
        } finally {
          if (!signal?.aborted) completed = true;
        }
      };
    }
    return runtime;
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

  useFixtureLifetime(runtime);

  const themeClass = props.theme === "dark" ? "workbench-dark" : "";

  // Theme-token controls are written as one scoped rule. Two classes beat the
  // preset class, so individual tokens win over the light/dark palette.
  const tokenClass = `workbench-tokens-${props.instanceId}`;
  const tokenDeclarations = [
    ["--thread-spool-background", props.tokenBackground],
    ["--thread-spool-foreground", props.tokenForeground],
    ["--thread-spool-muted", props.tokenMuted],
    ["--thread-spool-border", props.tokenBorder],
    ["--thread-spool-secondary", props.tokenSecondary],
    ["--thread-spool-accent", props.tokenAccent],
    ["--thread-spool-error", props.tokenError],
    ["--thread-spool-avatar-radius", props.tokenAvatarRadius],
    ["--thread-spool-content-width", props.tokenContentWidth],
    [
      "--thread-spool-contrast",
      props.tokenContrast === undefined ? undefined : String(props.tokenContrast),
    ],
  ]
    .filter((entry): entry is [string, string] => Boolean(entry[1]))
    .map(([name, value]) => `${name}: ${value}`)
    .join("; ");
  const tokenCss = tokenDeclarations
    ? `.thread-spool-root.${tokenClass} { ${tokenDeclarations} }`
    : "";
  const rootClass = [
    themeClass,
    props.customClasses ? hostClasses.root : "",
    tokenCss ? tokenClass : "",
  ]
    .filter(Boolean)
    .join(" ");

  const {
    allowAnonymous,
    showProviderBadge,
    identityProviders,
    showHandle,
    showAuthorBadge,
    defaultAuthenticatedAvatarUrl,
    defaultGuestAvatarUrl,
    sortOptions,
    commentsPerPage,
    replyPreviewSize,
    replyFetchSize,
    replyRevealIncrement,
    maxReplyDepth,
    maxIndentationDepth,
    maxCommentLength,
    maxDisplayNameLength,
    inputMimeType,
    formHelp,
    commentsStaleTimeMs,
    policyCacheTimeMs,
  } = props;
  const config = useMemo(
    () =>
      discussionConfig({
        allowAnonymous,
        showProviderBadge,
        identityProviders,
        showHandle,
        showAuthorBadge,
        defaultAuthenticatedAvatarUrl,
        defaultGuestAvatarUrl,
        sortOptions,
        commentsPerPage,
        replyPreviewSize,
        replyFetchSize,
        replyRevealIncrement,
        maxReplyDepth,
        maxIndentationDepth,
        maxCommentLength,
        maxDisplayNameLength,
        inputMimeType,
        formHelp,
        commentsStaleTimeMs,
        policyCacheTimeMs,
      }),
    [
      allowAnonymous,
      showProviderBadge,
      identityProviders,
      showHandle,
      showAuthorBadge,
      defaultAuthenticatedAvatarUrl,
      defaultGuestAvatarUrl,
      sortOptions,
      commentsPerPage,
      replyPreviewSize,
      replyFetchSize,
      replyRevealIncrement,
      maxReplyDepth,
      maxIndentationDepth,
      maxCommentLength,
      maxDisplayNameLength,
      inputMimeType,
      formHelp,
      commentsStaleTimeMs,
      policyCacheTimeMs,
    ],
  );
  const classNames = useMemo(
    () => ({ ...(props.customClasses ? hostClasses : {}), root: rootClass }),
    [props.customClasses, rootClass],
  );
  const components = useMemo(
    () => (props.crashOnRender ? { CommentContent: CrashingContent } : undefined),
    [props.crashOnRender],
  );

  return (
    <ThreadSpoolProvider
      adapter={runtime.adapter}
      session={{
        sessionKey: session.viewer + "-" + session.version,
        viewer:
          props.viewer === "alice"
            ? { displayName: "Alice (Author)", avatarUrl: fixtureAvatar }
            : null,
        onSignIn: () => props.onViewerChange("alice"),
        onSignOut: () => props.onViewerChange("guest"),
      }}
      config={config}
    >
      <WorkbenchInstance
        instanceId={props.instanceId}
        width={props.width}
        devtoolsPanelPosition={props.devtoolsPanelPosition}
        onReset={props.onReset}
      >
        {tokenCss && <style>{tokenCss}</style>}
        <ThreadSpool
          discussionId={props.instanceId + "-fixture"}
          discussionOwner={{ provider: "github", id: "alice" }}
          classNames={classNames}
          components={components}
        />
      </WorkbenchInstance>
    </ThreadSpoolProvider>
  );
}
