import type { Meta, StoryObj } from "@storybook/react-vite";
import Throbber from "../../../../packages/thread-spool/src/react/ui/primitives/Throbber";

const meta = {
  title: "Components/Throbber",
  component: Throbber,
  args: { label: "Loading", spinner: "dots" },
  parameters: { layout: "centered" },
} satisfies Meta<typeof Throbber>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Dots: Story = {};
