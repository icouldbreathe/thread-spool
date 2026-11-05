import { useState, useSyncExternalStore } from "react";
import type { FixtureFailure, FixtureRuntime } from "../fixture/runtime.ts";

const failureTargets = [
  { target: "getRootComments", label: "Root read" },
  { target: "getReplies", label: "Reply read" },
  { target: "continuation", label: "Reply continuation" },
  { target: "getViewerCommentPolicy", label: "Viewer policy" },
  { target: "create", label: "Create" },
  { target: "update", label: "Update" },
  { target: "delete", label: "Delete" },
] satisfies { target: FixtureFailure["target"]; label: string }[];

export function FixtureCommands({
  runtime,
  onReset,
}: {
  runtime: FixtureRuntime;
  onReset(): void;
}) {
  const snapshot = useSyncExternalStore(
    runtime.subscribe,
    runtime.getSnapshot,
    runtime.getSnapshot,
  );
  const [target, setTarget] = useState<FixtureFailure["target"]>("getRootComments");
  const [kind, setKind] = useState<FixtureFailure["kind"]>("default");
  const [replyLimit, setReplyLimit] = useState(0);

  return (
    <div className="workbench-commands" role="group" aria-label="Fixture commands">
      <button type="button" onClick={onReset}>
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
      <label>
        Next reply limit
        <select
          aria-label="Next reply limit"
          value={replyLimit}
          onChange={(event) => setReplyLimit(Number(event.target.value))}
        >
          <option value={0}>Empty (0)</option>
          <option value={2}>At most 2 items</option>
        </select>
      </label>
      <button
        type="button"
        title="Applies once to the next reply adapter call, including continuation reads."
        onClick={() => runtime.limitNextReply(replyLimit)}
      >
        Limit next reply
      </button>
      <button type="button" onClick={() => runtime.clearJournal()}>
        Clear fixture journal
      </button>
      <output role="status">
        {snapshot.armedFailure
          ? "Armed: " +
            failureTargets.find((entry) => entry.target === snapshot.armedFailure?.target)?.label +
            " (" +
            snapshot.armedFailure.kind +
            ")"
          : "No failure armed"}
      </output>
    </div>
  );
}
