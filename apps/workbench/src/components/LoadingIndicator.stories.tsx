import type { Meta, StoryObj } from "@storybook/react-vite";
import LoadingIndicator from "../../../../packages/thread-spool/src/react/ui/primitives/LoadingIndicator";
import { withThreadSpoolRoot } from "./withThreadSpoolRoot";

const meta = {
  title: "Components/Primitives/LoadingIndicator",
  component: LoadingIndicator,
  parameters: { layout: "centered" },
  decorators: [withThreadSpoolRoot],
} satisfies Meta<typeof LoadingIndicator>;
export default meta;
type Story = StoryObj<typeof meta>;
export const ThreadArc: Story = {
  name: "Thread arc",
};
