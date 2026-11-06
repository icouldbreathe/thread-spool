import type { Meta, StoryObj } from "@storybook/react-vite";
import LoadingIndicator from "../../../../packages/thread-spool/src/react/ui/primitives/LoadingIndicator";
import { withThreadSpoolRoot } from "./withThreadSpoolRoot";

const meta = {
  title: "Components/Primitives/LoadingIndicator",
  component: LoadingIndicator,
  args: { label: "Loading", spinner: "dots" },
  parameters: { layout: "centered" },
  decorators: [withThreadSpoolRoot],
} satisfies Meta<typeof LoadingIndicator>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Dots: Story = {};
