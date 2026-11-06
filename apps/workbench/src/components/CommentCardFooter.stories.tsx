import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { CommentCardFooter } from "../../../../packages/thread-spool/src/react/ui/comments/card/CommentCardFooter";
import { baseComment } from "./componentComment";
import { withThreadSpoolRoot } from "./withThreadSpoolRoot";

const editedComment = {
  ...baseComment,
  timestamps: {
    ...baseComment.timestamps,
    updatedAt: "2026-01-02T00:00:00.000Z",
  },
};

const meta = {
  title: "Components/Comments/CommentCardFooter",
  component: CommentCardFooter,
  args: {
    comment: baseComment,
    action: null,
    onReply: fn(),
    onEdit: fn(),
    canReply: true,
    canEdit: true,
    canDelete: true,
    onDelete: fn(),
    isDeleting: false,
  },
  argTypes: {
    comment: { control: false },
    action: { control: "radio", options: [null, "reply", "edit"] },
    onReply: { control: false },
    onEdit: { control: false },
    canReply: { control: "boolean" },
    canEdit: { control: "boolean" },
    canDelete: { control: "boolean" },
    onDelete: { control: false },
    isDeleting: { control: "boolean" },
  },
  parameters: { layout: "centered" },
  decorators: [withThreadSpoolRoot],
} satisfies Meta<typeof CommentCardFooter>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Actions: Story = {};

export const ReadOnly: Story = {
  args: { canReply: false, canEdit: false, canDelete: false },
};

export const Replying: Story = {
  args: { action: "reply" },
};

export const Editing: Story = {
  args: { action: "edit" },
};

export const Deleting: Story = {
  args: { isDeleting: true },
};

export const Edited: Story = {
  args: { comment: editedComment },
};
