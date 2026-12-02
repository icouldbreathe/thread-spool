import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import ThreadNode from "@/react/ui/comments/thread/ThreadNode";
import { ComponentFixture } from "./ComponentFixture";
import { withThreadSpoolRoot } from "../components/withThreadSpoolRoot";

type Args = {
  dataset: "realistic" | "generated";
  replyCount: number;
  nestedDepth: number;
  maxIndentationDepth: number;
};
function ThreadExample({ dataset, replyCount, nestedDepth, maxIndentationDepth }: Args) {
  return (
    // The fixture reads its seed once, so a changed control builds a new one. A generated
    // root is one plain line, not the long prose sample, so the thread is what the story shows.
    <ComponentFixture
      key={`${dataset}-${replyCount}-${nestedDepth}`}
      seed={
        dataset === "realistic"
          ? { dataset, thread: "motion-config" }
          : { dataset, replyCount, nestedDepth, plainRoot: true }
      }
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
 * load, collapse and page as in a discussion. The default is a realistic thread four levels deep;
 * the stories that need a number of replies or levels use generated data, which the reply and
 * nesting controls shape.
 */
const meta = {
  component: ThreadExample,
  decorators: [withThreadSpoolRoot],
  args: { dataset: "realistic", replyCount: 3, nestedDepth: 0, maxIndentationDepth: 3 },
  argTypes: {
    dataset: {
      name: "Dataset",
      control: { type: "select", labels: { realistic: "Realistic", generated: "Generated" } },
      options: ["realistic", "generated"],
    },
    replyCount: {
      name: "Direct replies",
      control: { type: "number", min: 0, step: 1 },
      if: { arg: "dataset", eq: "generated" },
    },
    nestedDepth: {
      name: "Nested branch depth",
      control: { type: "number", min: 0, step: 1 },
      if: { arg: "dataset", eq: "generated" },
    },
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
  args: { dataset: "generated", replyCount: 8 },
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
  args: { dataset: "generated", replyCount: 2, nestedDepth: 5 },
};
export const CappedIndentation: Story = {
  name: "Capped indentation",
  args: { maxIndentationDepth: 1 },
};
