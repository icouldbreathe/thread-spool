import type { ComponentProps } from "react";
import { useArgs } from "storybook/preview-api";
import type { Meta, StoryObj } from "@storybook/react-vite";
import FeedNavigation from "../../../../packages/thread-spool/src/react/ui/navigation/FeedNavigation";
import { withThreadSpoolRoot } from "./withThreadSpoolRoot";

type FeedNavigationArgs = ComponentProps<typeof FeedNavigation>;
type FeedNavigationStoryArgs = Pick<
  FeedNavigationArgs,
  "sortBy" | "page" | "totalPages" | "hasNextPage"
>;

const meta = {
  title: "Components/Navigation/FeedNavigation",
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
  render: function Render(args: FeedNavigationStoryArgs) {
    // Storybook preview hooks must run in the story function, not a child component.
    const [, updateArgs] = useArgs<FeedNavigationStoryArgs>();
    return (
      <FeedNavigation
        {...args}
        setSortBy={(sortBy) => updateArgs({ sortBy })}
        setPage={(page) => updateArgs({ page })}
        scrollToTopRef={null}
      />
    );
  },
} satisfies Meta<FeedNavigationStoryArgs>;

export default meta;
type Story = StoryObj<FeedNavigationStoryArgs>;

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
