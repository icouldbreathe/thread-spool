import { useFixtureLifetime } from "../fixture/useFixtureLifetime";
import { useLiveFixture } from "../fixture/liveFixtures";
import { useId, useLayoutEffect, useMemo, useState } from "react";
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
    props.plainRoot,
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
  bare,
  devtoolsPanelPosition,
  onReset,
  children,
}: {
  instanceId: string;
  width: WorkbenchArgs["width"];
  bare?: boolean;
  devtoolsPanelPosition?: DevtoolsPanelPosition;
  onReset(): void;
  children: ReactNode;
}) {
  return (
    <article
      className={bare ? "workbench-instance workbench-instance-bare" : "workbench-instance"}
      data-fixture={instanceId}
    >
      {!bare && (
        <>
          <header className="workbench-heading">
            <h1>Thread Spool</h1>
            <span>
              {instanceId === "default" ? "Discussion preview" : "Independent discussion"}
            </span>
          </header>
          <div className="workbench-commands" role="group" aria-label="Fixture commands">
            <button type="button" onClick={onReset}>
              Reset data
            </button>
          </div>
        </>
      )}
      <div
        className="workbench-discussion"
        style={{ maxWidth: width === "fluid" ? undefined : width + "px" }}
      >
        {children}
      </div>
      {!bare && (
        <div className="workbench-devtools">
          <QueryDevtools panelPosition={devtoolsPanelPosition} />
        </div>
      )}
    </article>
  );
}

function FixtureGeneration(props: HarnessProps & { onReset(): void }) {
  // Creation is inert until the first adapter call, so StrictMode's discarded
  // initializer cannot leave a live controller, timer or subscription behind.
  const { includeRootTotal, ...seed } = pick(props, dataSetupKeys);
  const [runtime] = useState(() =>
    createFixtureRuntime({
      seed: { ...seed, plainRoot: props.plainRoot },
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
  useLiveFixture(props.instanceId, runtime, props.onReset);

  const themeClass = props.theme === "dark" ? "workbench-dark" : "";

  // Theme-token controls are written as one scoped rule. Two classes beat the
  // preset class, so individual tokens win over the light/dark palette. The class
  // comes from the React id, not the instance id: stories that share an instance
  // id can sit on one docs page, and each rule must reach its own section only.
  const tokenClass = `workbench-tokens-${useId().replace(/[^\w-]/g, "")}`;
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
        bare={props.bare}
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
