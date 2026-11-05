import type { ComponentProps } from "react";
import { useArgs } from "storybook/preview-api";
import type { Meta, StoryObj } from "@storybook/react-vite";
import CommentNav from "../../../../packages/thread-spool/src/react/ui/navigation/CommentNav";
import { withThreadSpoolRoot } from "./withThreadSpoolRoot";

type CommentNavArgs = ComponentProps<typeof CommentNav>;
type CommentNavStoryArgs = Pick<CommentNavArgs, "sortBy" | "page" | "totalPages" | "hasNextPage">;

const meta = {
  title: "Components/Navigation/CommentNav",
  args: {
    sortBy: "newest",
    page: 1,
    totalPages: 3,
  },
  argTypes: {
    sortBy: { control: "radio", options: ["newest", "oldest"] },
    page: { control: { type: "number", min: 1, step: 1 } },
    totalPages: { control: { type: "number", min: 1, step: 1 } },
    hasNextPage: { control: "boolean" },
  },
  parameters: { layout: "padded" },
  decorators: [withThreadSpoolRoot],
  render: function Render(args: CommentNavStoryArgs) {
    // Storybook preview hooks must run in the story function, not a child component.
    const [, updateArgs] = useArgs<CommentNavStoryArgs>();
    return (
      <CommentNav
        {...args}
        setSortBy={(sortBy) => updateArgs({ sortBy })}
        setPage={(page) => updateArgs({ page })}
        scrollToTopRef={null}
      />
    );
  },
} satisfies Meta<CommentNavStoryArgs>;

export default meta;
type Story = StoryObj<CommentNavStoryArgs>;

export const FewPages: Story = {};

export const ManyPages: Story = {
  args: { page: 6, totalPages: 12 },
};

export const LastPage: Story = {
  args: { page: 12, totalPages: 12 },
};

export const UnknownTotal: Story = {
  args: { page: 3, totalPages: undefined, hasNextPage: true },
};

export const OldestFirst: Story = {
  args: { sortBy: "oldest", page: 2, totalPages: 5 },
};
