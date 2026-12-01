import { useFixtureLifetime } from "../fixture/useFixtureLifetime";
import { useLayoutEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { ThreadSpool, ThreadSpoolProvider } from "@icouldbreathe/thread-spool";
import { createFixtureRuntime } from "../fixture/runtime";
import { fixtureAvatar } from "../fixture/data";
import {
  configKeys,
  dataSetupKeys,
  discussionConfig,
  pick,
  themeTokens,
  type HarnessProps,
  type WorkbenchArgs,
  type WorkbenchConfigArgs,
} from "./settings";
import { CrashingContent } from "./CrashingContent";
import { QueryDevtools, type DevtoolsPanelPosition } from "./QueryDevtools";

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
    ...dataSetupKeys.map((key) => props[key]),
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
      <div className="workbench-commands" role="group" aria-label="Fixture commands">
        <button type="button" onClick={onReset}>
          Reset data
        </button>
      </div>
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
  const { includeRootTotal, ...seed } = pick(props, dataSetupKeys);
  const [runtime] = useState(() =>
    createFixtureRuntime({
      seed,
      viewer: props.viewer,
      delayMs: props.delayMs,
      holdRequests: props.holdRequests,
      includeRootTotal,
      initialFailure: props.initialFailure,
      onEvent: props.onEvent,
    }),
  );

  const [session, setSession] = useState({ viewer: props.viewer, version: 0 });
  if (session.viewer !== props.viewer)
    setSession({ viewer: props.viewer, version: session.version + 1 });

  useLayoutEffect(() => {
    runtime.configure({ viewer: props.viewer, delayMs: props.delayMs });
  }, [runtime, props.viewer, props.delayMs]);

  useFixtureLifetime(runtime);

  const themeClass = props.theme === "dark" ? "workbench-dark" : "";

  // Theme-token controls are written as one scoped rule. Two classes beat the
  // preset class, so individual tokens win over the light/dark palette.
  const tokenClass = `workbench-tokens-${props.instanceId}`;
  const tokenDeclarations = themeTokens
    .flatMap(({ arg, cssVar }) => {
      const value = props[arg];
      const text = typeof value === "number" ? String(value) : value;
      return text ? [`${cssVar}: ${text}`] : [];
    })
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

  // The config values are plain JSON, so their serialised form is a stable memo key.
  const configJson = JSON.stringify(pick(props, configKeys));
  const config = useMemo(
    () => discussionConfig(JSON.parse(configJson) as WorkbenchConfigArgs),
    [configJson],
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
