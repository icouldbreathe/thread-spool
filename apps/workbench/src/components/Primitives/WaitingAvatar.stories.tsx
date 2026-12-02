import type { Meta, StoryObj } from "@storybook/react-vite";
import { WaitingAvatar } from "@/react/ui/primitives/WaitingAvatar";
import { withThreadSpoolRoot } from "../withThreadSpoolRoot";

const meta = {
  component: WaitingAvatar,
  parameters: { layout: "centered" },
  decorators: [withThreadSpoolRoot],
  // An avatar fills the box its owner gives it: here the 32px a comment's avatar has.
  render: () => (
    <div style={{ inlineSize: 32, blockSize: 32 }}>
      <WaitingAvatar />
    </div>
  ),
} satisfies Meta<typeof WaitingAvatar>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = {};
