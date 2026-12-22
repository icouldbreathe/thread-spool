import preview from "#.storybook/preview";
import { useState } from "react";
import { useArgs } from "storybook/preview-api";
import { DiscussionHarness } from "../DiscussionHarness";
import { defaultWorkbenchArgs, type WorkbenchArgs } from "../settings";
import type { FixtureViewer } from "../../fixture/runtime";
import { globalPalette, type PaletteSetting } from "../palettes";
import { DiscussionDocs } from "./DiscussionDocs";
import {
  discussionMeta,
  type DiscussionTypes,
  observeDefault,
  observeSecond,
  resolveArgs,
} from "./shared";

const meta = preview.type<DiscussionTypes>().meta({
  ...discussionMeta,
  title: "Pages",
  // Only this file gets a docs page: the other groups spread `discussionMeta`, not this meta.
  tags: ["autodocs"],
  parameters: {
    docs: {
      description: {
        component:
          "The assembled discussion with every setting as a control. Below the playground, the table lists each setting by group with what it does. Changing a value in the table updates the playground above it.",
      },
      page: DiscussionDocs,
      canvas: { sourceState: "none" },
    },
  },
});

export const Playground = meta.story({
  args: { maxIndentationDepth: 10 },
});

function IndependentDiscussions({
  args,
  palette,
  onViewerChange,
}: {
  args: WorkbenchArgs;
  palette: PaletteSetting;
  onViewerChange(viewer: FixtureViewer): void;
}) {
  const [secondViewer, setSecondViewer] = useState(defaultWorkbenchArgs.viewer);
  return (
    <div className="workbench-comparison">
      <DiscussionHarness
        {...resolveArgs(args, palette)}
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
export const IndependentInstances = meta.story({
  name: "Independent instances",
  tags: ["!autodocs"],
  render: function Render(args, { globals }) {
    const [, updateArgs] = useArgs<WorkbenchArgs>();
    return (
      <IndependentDiscussions
        args={args}
        palette={globalPalette(globals)}
        onViewerChange={(viewer) => updateArgs({ viewer })}
      />
    );
  },
});
