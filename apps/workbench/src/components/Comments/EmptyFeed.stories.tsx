import type { Meta, StoryObj } from "@storybook/react-vite";
import EmptyFeed from "@/react/ui/comments/EmptyFeed";
import { withThreadSpoolRoot } from "../withThreadSpoolRoot";

/** What the feed shows in place of its list. Pages/States Empty shows it in a discussion. */
const meta = {
  component: EmptyFeed,
  tags: ["autodocs"],
  args: { variant: "discussion" },
  argTypes: { variant: { control: "radio", options: ["discussion", "page"] } },
  parameters: { layout: "padded" },
  decorators: [withThreadSpoolRoot],
} satisfies Meta<typeof EmptyFeed>;

export default meta;
type Story = StoryObj<typeof meta>;

/** No comments at all: a face waits where the first comment's avatar will sit. */
export const NoCommentsYet: Story = { name: "No comments yet" };

/** A later page with nothing left on it, for example after its last comment was deleted. */
export const EmptyPage: Story = { name: "Empty page", args: { variant: "page" } };
