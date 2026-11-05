import type { Meta, StoryObj } from "@storybook/react-vite";
import { StatusMessage } from "../../../../packages/thread-spool/src/react/ui/feedback/StatusMessage";
import { withThreadSpoolRoot } from "./withThreadSpoolRoot";

const meta = {
  title: "Components/Feedback/StatusMessage",
  component: StatusMessage,
  args: {
    loading: false,
    errorMsg: null,
    successMsg: null,
    loadingText: "Posting..",
  },
  argTypes: {
    id: { control: false },
    loading: { control: "boolean" },
    errorMsg: { control: "text" },
    successMsg: { control: "text" },
    loadingText: { control: "text" },
  },
  parameters: { layout: "centered" },
  decorators: [withThreadSpoolRoot],
} satisfies Meta<typeof StatusMessage>;

export default meta;
type Story = StoryObj<typeof meta>;

// No idle story: the component intentionally renders nothing without a status.

export const Loading: Story = {
  args: { loading: true },
};

export const Error: Story = {
  args: { errorMsg: "Something went wrong while posting. Check the discussion and try again." },
};

export const Success: Story = {
  args: { successMsg: "Posted!" },
};
