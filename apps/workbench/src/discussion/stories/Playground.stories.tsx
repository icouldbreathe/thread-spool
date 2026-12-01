import { useState } from "react";
import { useArgs } from "storybook/preview-api";
import { DiscussionHarness } from "../DiscussionHarness";
import { defaultWorkbenchArgs, type WorkbenchArgs } from "../settings";
import type { FixtureViewer } from "../../fixture/runtime";
import { discussionMeta, observeDefault, observeSecond, type DiscussionStory } from "./shared";

const meta = { ...discussionMeta, title: "Discussion" };
export default meta;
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
        {...args}
        instanceId="default"
        devtoolsPanelPosition="left"
        onViewerChange={onViewerChange}
        onEvent={observeDefault}
      />
      <div className="workbench-dark-surface workbench-host-dark">
        <DiscussionHarness
          {...defaultWorkbenchArgs}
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
  render: function Render(args) {
    const [, updateArgs] = useArgs<WorkbenchArgs>();
    return (
      <IndependentDiscussions args={args} onViewerChange={(viewer) => updateArgs({ viewer })} />
    );
  },
};

/** The largest fixture the workbench can build: every root holds every reply. */
export const StressTest: DiscussionStory = {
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
