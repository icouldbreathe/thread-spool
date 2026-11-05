import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { ReplyLoadMore } from "../../../../packages/thread-spool/src/react/ui/comments/thread/ReplyLoadMore";
import { withThreadSpoolRoot } from "./withThreadSpoolRoot";

const meta = {
  title: "Components/Comments/ReplyLoadMore",
  component: ReplyLoadMore,
  args: {
    drawLine: true,
    hasMore: true,
    loading: false,
    errorMessage: null,
    onLoadMore: fn(),
    onRetry: fn(),
  },
  argTypes: {
    drawLine: { control: "boolean" },
    hasMore: { control: "boolean" },
    loading: { control: "boolean" },
    errorMessage: { control: "text" },
    onLoadMore: { control: false },
    onRetry: { control: false },
  },
  parameters: { layout: "centered" },
  decorators: [withThreadSpoolRoot],
} satisfies Meta<typeof ReplyLoadMore>;

export default meta;
type Story = StoryObj<typeof meta>;

export const LoadMore: Story = {};

export const Loading: Story = {
  args: { loading: true },
};

export const Error: Story = {
  args: {
    errorMessage: "Something went wrong while loading replies. Please try again.",
  },
};

export const Retrying: Story = {
  args: {
    loading: true,
    errorMessage: "Something went wrong while loading replies. Please try again.",
  },
};
