import { useState } from "react";
import { useArgs } from "storybook/preview-api";
import { DiscussionHarness } from "../DiscussionHarness";
import { defaultWorkbenchArgs, type WorkbenchArgs } from "../settings";
import type { FixtureViewer } from "../../fixture/runtime";
import { DiscussionDocs } from "./DiscussionDocs";
import {
  discussionMeta,
  observeDefault,
  observeSecond,
  resolveArgs,
  type DiscussionStory,
} from "./shared";

/**
 * The assembled discussion with every setting as a control. Below the playground, the table
 * lists each setting by group with what it does. Changing a value in the table updates the
 * playground above it.
 */
export default {
  ...discussionMeta,
  title: "Pages",
  // Only this file gets a docs page: the other groups spread `discussionMeta`, not this meta.
  tags: ["autodocs"],
  parameters: { docs: { page: DiscussionDocs, canvas: { sourceState: "none" } } },
};
export const Playground: DiscussionStory = {
  args: { maxIndentationDepth: 10 },
};
function IndependentDiscussions({
  args,
  onViewerChange,
}: {
  args: WorkbenchArgs;
  onViewerChange(viewer: FixtureViewer): void;
}) {
  const [secondViewer, setSecondViewer] = useState(defaultWorkbenchArgs.viewer);
  return (
    <div className="workbench-comparison">
      <DiscussionHarness
        {...resolveArgs(args)}
        instanceId="default"
        devtoolsPanelPosition="left"
        onViewerChange={onViewerChange}
        onEvent={observeDefault}
      />
      <div className="workbench-dark-surface workbench-host-dark">
        <DiscussionHarness
          {...resolveArgs(defaultWorkbenchArgs)}
          width={args.width}
          viewer={secondViewer}
          theme="dark"
          instanceId="second"
          devtoolsPanelPosition="right"
          onViewerChange={setSecondViewer}
          onEvent={observeSecond}
        />
      </div>
    </div>
  );
}

/**
 * Two discussions with separate runtimes, one light and one dark on purpose.
 * Their settings start out the same apart from that.
 */
export const IndependentInstances: DiscussionStory = {
  name: "Independent instances",
  tags: ["!autodocs"],
  render: function Render(args) {
    const [, updateArgs] = useArgs<WorkbenchArgs>();
    return (
      <IndependentDiscussions args={args} onViewerChange={(viewer) => updateArgs({ viewer })} />
    );
  },
};

/** The largest fixture the workbench can build: every root holds every reply. */
export const StressTest: DiscussionStory = {
  name: "Stress test",
  tags: ["!autodocs"],
  args: {
    rootCount: 500,
    replyCount: 500,
    nestedDepth: 500,
    commentsPerPage: 500,
    replyPreviewSize: 300,
    replyRevealIncrement: 500,
    maxIndentationDepth: 10,
  },
};
