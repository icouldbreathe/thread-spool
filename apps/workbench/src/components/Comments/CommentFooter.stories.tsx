import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { CommentFooter } from "@/react/ui/comments/card/CommentFooter";
import { baseComment } from "../componentComment";
import { withThreadSpoolRoot } from "../withThreadSpoolRoot";

const editedComment = {
  ...baseComment,
  timestamps: {
    ...baseComment.timestamps,
    updatedAt: "2026-01-02T00:00:00.000Z",
  },
};

/** Dated when the story loads, so it reads as just posted. */
const justPosted = { ...baseComment, timestamps: { createdAt: new Date().toISOString() } };

const meta = {
  component: CommentFooter,
  tags: ["autodocs"],
  args: {
    comment: baseComment,
    formOpen: false,
    onReply: fn(),
    onEdit: fn(),
    canReply: true,
    canEdit: true,
    canDelete: true,
    onDelete: fn(),
  },
  argTypes: {
    comment: { control: false },
    authorNameId: { control: false },
    formOpen: { control: "boolean" },
    onReply: { control: false },
    onEdit: { control: false },
    canReply: { control: "boolean" },
    canEdit: { control: "boolean" },
    canDelete: { control: "boolean" },
    onDelete: { control: false },
  },
  parameters: { layout: "centered" },
  decorators: [withThreadSpoolRoot],
} satisfies Meta<typeof CommentFooter>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Actions: Story = { name: "Default" };

export const ReadOnly: Story = {
  name: "Read only",
  args: { canReply: false, canEdit: false, canDelete: false },
};

/** A reply, edit or delete form is open below, so only the time is left. */
export const FormOpen: Story = {
  name: "Form open",
  args: { formOpen: true },
};

export const JustPosted: Story = {
  name: "Just posted",
  args: { comment: justPosted },
};

export const Edited: Story = {
  args: { comment: editedComment },
};
