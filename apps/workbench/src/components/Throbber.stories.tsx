import type { Meta, StoryObj } from "@storybook/react-vite";
import Throbber from "../../../../packages/thread-spool/src/react/ui/primitives/Throbber";
import { withThreadSpoolRoot } from "./withThreadSpoolRoot";

const meta = {
  title: "Components/Primitives/Throbber",
  component: Throbber,
  args: { label: "Loading", spinner: "dots" },
  parameters: { layout: "centered" },
  decorators: [withThreadSpoolRoot],
} satisfies Meta<typeof Throbber>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Dots: Story = {};
