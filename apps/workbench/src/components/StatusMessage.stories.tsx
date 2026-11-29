import type { Meta, StoryObj } from "@storybook/react-vite";
import { StatusMessage } from "../../../../packages/thread-spool/src/react/ui/feedback/StatusMessage";
import { withThreadSpoolRoot } from "./withThreadSpoolRoot";

const meta = {
  title: "Components/Feedback/StatusMessage",
  component: StatusMessage,
  args: { errorMsg: null },
  argTypes: {
    id: { control: false },
    errorMsg: { control: "text" },
  },
  parameters: { layout: "centered" },
  decorators: [withThreadSpoolRoot],
} satisfies Meta<typeof StatusMessage>;

export default meta;
type Story = StoryObj<typeof meta>;

// No idle or pending story: the component only renders a failure. Pending and
// completed writes are carried by the form's commit button.

export const Error: Story = {
  args: {
    errorMsg: "Something went wrong while posting. Check the discussion before trying again.",
  },
};
