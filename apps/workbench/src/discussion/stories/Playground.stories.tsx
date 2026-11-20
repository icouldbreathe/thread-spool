import { useState } from "react";
import { useArgs } from "storybook/preview-api";
import { DiscussionHarness } from "../DiscussionHarness";
import { defaultWorkbenchArgs, type WorkbenchArgs } from "../settings";
import type { FixtureViewer } from "../../fixture/runtime.ts";
import { discussionMeta, observeDefault, observeNight, type DiscussionStory } from "./shared";

const meta = { ...discussionMeta, title: "Discussion" };
export default meta;
export const Playground: DiscussionStory = {
  args: {
    nestedDepth: 5,
    maxIndentationDepth: 10,
  },
};
function IndependentDiscussions({
  args,
  onViewerChange,
}: {
  args: WorkbenchArgs;
  onViewerChange(viewer: FixtureViewer): void;
}) {
  const [secondViewer, setSecondViewer] = useState<FixtureViewer>("guest");
  return (
    <div className="workbench-comparison">
      <DiscussionHarness
        {...args}
        instanceId="default"
        devtoolsPanelPosition="left"
        onViewerChange={onViewerChange}
        onEvent={observeDefault}
      />
      <DiscussionHarness
        {...defaultWorkbenchArgs}
        width={args.width}
        viewer={secondViewer}
        theme="night"
        customAvatar
        instanceId="night"
        devtoolsPanelPosition="right"
        onViewerChange={setSecondViewer}
        onEvent={observeNight}
      />
    </div>
  );
}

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
    mixedAuthors: true,
    deletedParent: true,
    viewer: "alice",
    delayMs: 40,
    includeRootTotal: true,
    theme: "light",
    width: "fluid",
    customAvatar: false,
    customClasses: false,
    allowAnonymous: true,
    commentsPerPage: 500,
    replyPreviewSize: 300,
    replyFetchSize: 15,
    replyRevealIncrement: 500,
    maxReplyDepth: null,
    maxIndentationDepth: 10,
    maxCommentLength: 2000,
    maxDisplayNameLength: 50,
    inputMimeType: "text/markdown",
    commentsStaleTimeMs: 30000,
    policyCacheTimeMs: 300000,
  },
};
