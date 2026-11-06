import type { Meta, StoryObj } from "@storybook/react-vite";
import CommentsLoading from "../../../../packages/thread-spool/src/react/ui/comments/CommentsLoading";
import { withThreadSpoolRoot } from "./withThreadSpoolRoot";

const meta = {
  title: "Components/Comments/CommentsLoading",
  component: CommentsLoading,
  args: {
    loading: true,
    count: 1,
    immediate: true,
    type: "skeleton",
  },
  argTypes: {
    loading: { control: "boolean" },
    count: { control: { type: "number", min: 1, step: 1 } },
    immediate: { control: "boolean" },
    type: { control: "radio", options: ["skeleton", "text"] },
  },
  parameters: { layout: "padded" },
  decorators: [withThreadSpoolRoot],
} satisfies Meta<typeof CommentsLoading>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Skeleton: Story = {};

export const SkeletonList: Story = {
  args: { count: 3 },
};

export const Text: Story = {
  args: { type: "text" },
};

export const Delayed: Story = {
  args: { immediate: false },
  parameters: {
    docs: {
      description: {
        story: "The skeleton stays hidden for 500 ms so quick loads do not flash a placeholder.",
      },
    },
  },
};
