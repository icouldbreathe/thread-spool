import preview from "#.storybook/preview";
import { WaitingAvatar } from "@/react/ui/primitives/WaitingAvatar";
import { withThreadSpoolRoot } from "../withThreadSpoolRoot";

const meta = preview.meta({
  component: WaitingAvatar,
  parameters: { layout: "centered" },
  decorators: [withThreadSpoolRoot],
  // An avatar fills the box its owner gives it: here the 32px a comment's avatar has.
  render: () => (
    <div style={{ inlineSize: 32, blockSize: 32 }}>
      <WaitingAvatar />
    </div>
  ),
});
export const Default = meta.story();
