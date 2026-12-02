import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import ThreadNode from "@/react/ui/comments/thread/ThreadNode";
import { ComponentFixture } from "../ComponentFixture";
import { withThreadSpoolRoot } from "../withThreadSpoolRoot";

type Args = { replyCount: number; nestedDepth: number; maxIndentationDepth: number };
function ThreadExample({ replyCount, nestedDepth, maxIndentationDepth }: Args) {
  return (
    // The fixture reads its seed once, so a changed control builds a new one. The root is one
    // plain line, not the long prose sample, so the thread is what the story shows.
    <ComponentFixture
      key={`${replyCount}-${nestedDepth}`}
      seed={{ replyCount, nestedDepth, plainRoot: true }}
      threadConfig={{ maxIndentationDepth }}
    >
      {(_view, node) => (
        // A thread node is a list item, as in the feed's list.
        <ul>
          <ThreadNode node={node} depth={0} active />
        </ul>
      )}
    </ComponentFixture>
  );
}
/**
 * One root comment with its replies, rendered by `ThreadNode`. Fixture-backed, so the replies
 * load, collapse and page as in a discussion.
 */
const meta = {
  tags: ["connected"],
  component: ThreadExample,
  decorators: [withThreadSpoolRoot],
  args: { replyCount: 3, nestedDepth: 0, maxIndentationDepth: 3 },
  argTypes: {
    replyCount: { name: "Direct replies", control: { type: "number", min: 0, step: 1 } },
    nestedDepth: { name: "Nested branch depth", control: { type: "number", min: 0, step: 1 } },
    maxIndentationDepth: {
      name: "Max indentation depth",
      control: { type: "number", min: 0, step: 1 },
    },
  },
} satisfies Meta<typeof ThreadExample>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const CollapsedReplies: Story = {
  name: "Collapsed replies",
  args: { replyCount: 8 },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByRole("button", { name: "Hide 8 replies" }));
    await expect(canvas.getByRole("button", { name: "View 8 replies" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
  },
};
export const NestedReplies: Story = {
  name: "Nested replies",
  args: { replyCount: 2, nestedDepth: 5 },
};
export const CappedIndentation: Story = {
  name: "Capped indentation",
  args: { replyCount: 2, nestedDepth: 5, maxIndentationDepth: 1 },
};
