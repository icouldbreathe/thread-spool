import { useEffect, useState } from "react";
import { ThreadSpool, ThreadSpoolProvider } from "@icouldbreathe/thread-spool";
import type { ThreadSpoolConfig } from "@icouldbreathe/thread-spool";
import { createVerificationAdapter } from "./adapter";

const params = new URLSearchParams(location.search);
const number = (key: string, fallback: number) =>
  params.has(key) ? Number(params.get(key)) : fallback;
const config: ThreadSpoolConfig = {
  commentsPerPage: number("commentsPerPage", 2),
  allowAnonymous: params.get("allowAnonymous") !== "false",
  replyPreviewSize: number("replyPreviewSize", 3),
  maxReplyDepth:
    params.has("maxReplyDepth") && params.get("maxReplyDepth") !== "null"
      ? number("maxReplyDepth", 0)
      : null,
  maxIndentationDepth: number("maxIndentationDepth", 3),
};
const instances = new Map<string, ReturnType<typeof createVerificationAdapter>>();
window.consumerVerification = {
  failNext(instance, operation) {
    const backend = instances.get(instance);
    if (!backend) throw new Error("Unknown verification instance: " + instance);
    backend.failNext(operation);
  },
};

function Discussion({ instanceId }: { instanceId: "default" | "night" }) {
  const [viewer, setViewer] = useState<"alice" | "guest">(
    instanceId === "night" || params.get("viewer") === "guest" ? "guest" : "alice",
  );
  const [backend] = useState(() =>
    createVerificationAdapter({
      rootCount: number("rootCount", 24),
      replyCount: number("replyCount", 45),
      nestedDepth: number("nestedDepth", 5),
      delayMs: number("delayMs", 40),
      includeRootTotal: params.get("includeRootTotal") !== "false",
      viewer,
    }),
  );
  // The verification app has no control panel; browser tests can fail one adapter call.
  useEffect(() => {
    instances.set(instanceId, backend);
    return () => {
      if (instances.get(instanceId) === backend) instances.delete(instanceId);
    };
  }, [instanceId, backend]);
  function changeViewer(next: "alice" | "guest") {
    backend.setViewer(next);
    setViewer(next);
  }
  return (
    <section
      data-fixture={instanceId}
      className={instanceId === "night" ? "night-surface" : undefined}
      style={{ maxWidth: params.has("width") ? params.get("width") + "px" : undefined }}
    >
      <ThreadSpoolProvider
        adapter={backend.adapter}
        session={{
          sessionKey: viewer,
          viewer: viewer === "alice" ? { displayName: "Alice" } : null,
          onSignIn: () => changeViewer("alice"),
          onSignOut: () => changeViewer("guest"),
        }}
        config={config}
      >
        <ThreadSpool
          discussionId={instanceId + "-fixture"}
          classNames={instanceId === "night" ? { root: "night-theme" } : undefined}
        />
      </ThreadSpoolProvider>
    </section>
  );
}

export default function Consumer() {
  return (
    <main>
      <Discussion instanceId="default" />
      {params.get("independent") === "true" && <Discussion instanceId="night" />}
    </main>
  );
}
