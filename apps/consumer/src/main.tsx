import { useState } from "react";
import { createRoot } from "react-dom/client";
import "@icouldbreathe/thread-spool/style.css";
import { DiscussionHarness } from "./workbench/DiscussionHarness";
import { defaultWorkbenchArgs, type WorkbenchArgs } from "./workbench/settings";
import "./shell.css";
import "./workbench/workbench.css";

function Discussion({ night, width }: { night: boolean; width: WorkbenchArgs["width"] }) {
  const [args, setArgs] = useState<WorkbenchArgs>(() => ({
    ...defaultWorkbenchArgs,
    theme: night ? "night" : "light",
    viewer: night ? "guest" : "alice",
    customAvatar: night,
  }));
  const update = (value: Partial<WorkbenchArgs>) =>
    setArgs((previous) => ({ ...previous, ...value }));
  return (
    <DiscussionHarness
      {...args}
      width={width}
      instanceId={night ? "night" : "default"}
      onViewerChange={(viewer) => update({ viewer })}
    >
      <div className="consumer-controls">
        <button
          type="button"
          onClick={() => update({ viewer: args.viewer === "alice" ? "guest" : "alice" })}
        >
          {args.viewer === "alice" ? "Use guest viewer" : "Use Alice viewer"}
        </button>
        <label>
          Theme
          <select
            aria-label="Theme"
            value={args.theme}
            onChange={(event) =>
              update({ theme: event.target.value === "night" ? "night" : "light" })
            }
          >
            <option value="light">Light</option>
            <option value="night">Night</option>
          </select>
        </label>
        <label>
          Guest posting
          <input
            type="checkbox"
            checked={args.allowAnonymous}
            onChange={(event) => update({ allowAnonymous: event.target.checked })}
          />
        </label>
        <label>
          Request delay (ms)
          <input
            type="number"
            min="0"
            value={args.delayMs}
            onChange={(event) => update({ delayMs: Number(event.target.value) })}
          />
        </label>
        <label>
          Root comments
          <input
            type="number"
            min="0"
            value={args.rootCount}
            onChange={(event) => update({ rootCount: Number(event.target.value) })}
          />
        </label>
        <label>
          Include root total
          <input
            type="checkbox"
            checked={args.includeRootTotal}
            onChange={(event) => update({ includeRootTotal: event.target.checked })}
          />
        </label>
      </div>
    </DiscussionHarness>
  );
}

function Consumer() {
  const [width, setWidth] = useState<WorkbenchArgs["width"]>("fluid");
  return (
    <main className="consumer-shell">
      <label className="consumer-width">
        Discussion width
        <select
          value={width}
          onChange={(event) => {
            const value = event.target.value;
            if (
              value === "fluid" ||
              value === "320" ||
              value === "390" ||
              value === "640" ||
              value === "768"
            )
              setWidth(value);
          }}
        >
          <option value="fluid">Fluid</option>
          {[320, 390, 640, 768].map((value) => (
            <option key={value} value={value}>
              {value}px
            </option>
          ))}
        </select>
      </label>
      <Discussion night={false} width={width} />
      <Discussion night width={width} />
    </main>
  );
}

const container = document.getElementById("consumer-root");
if (!container) throw new Error("Missing consumer fixture root");
createRoot(container).render(<Consumer />);
