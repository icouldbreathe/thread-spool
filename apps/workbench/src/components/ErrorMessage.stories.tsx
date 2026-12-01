import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import ErrorMessage from "../../../../packages/thread-spool/src/react/ui/feedback/ErrorMessage";
import { withThreadSpoolRoot } from "./withThreadSpoolRoot";

const meta = {
  title: "Components/Feedback/ErrorMessage",
  component: ErrorMessage,
  args: {
    message: "We couldn’t load comments. Please try again.",
  },
  argTypes: {
    message: { control: "text" },
    retry: { control: false },
    retrying: { control: "boolean" },
    variant: { control: "radio", options: ["block", "inline"] },
    className: { control: false },
  },
  parameters: { layout: "centered" },
  decorators: [withThreadSpoolRoot],
} satisfies Meta<typeof ErrorMessage>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Block: Story = {
  args: { retry: fn() },
};

export const Retrying: Story = {
  args: { retry: fn(), retrying: true },
};

export const WithoutRetry: Story = {};

export const Inline: Story = {
  args: { variant: "inline" },
};

export const LongMessage: Story = {
  args: {
    message:
      "We could not load this discussion because the connection ended before the server responded. Check your network and try again.",
    retry: fn(),
  },
};
