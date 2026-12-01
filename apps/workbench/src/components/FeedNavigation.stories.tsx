import type { ComponentProps } from "react";
import { useArgs } from "storybook/preview-api";
import type { Meta, StoryObj } from "@storybook/react-vite";
import FeedNavigation from "../../../../packages/thread-spool/src/react/ui/navigation/FeedNavigation";
import { withThreadSpoolRoot } from "./withThreadSpoolRoot";

type FeedNavigationArgs = ComponentProps<typeof FeedNavigation>;
type FeedNavigationStoryArgs = Pick<
  FeedNavigationArgs,
  "sortOptions" | "sortBy" | "page" | "totalPages" | "hasNextPage" | "pending"
> & {
  /** The room the navigation is given; unset fills the story. */
  width?: number;
};

const meta = {
  title: "Components/Navigation/FeedNavigation",
  args: {
    sortBy: "newest",
    page: 1,
    totalPages: 3,
  },
  argTypes: {
    sortOptions: { control: "object" },
    sortBy: { control: "text" },
    page: { control: { type: "number", min: 1, step: 1 } },
    totalPages: { control: { type: "number", min: 1, step: 1 } },
    hasNextPage: { control: "boolean" },
    pending: { control: "radio", options: [undefined, "sort", "page"] },
    width: { control: { type: "range", min: 220, max: 600, step: 4 } },
  },
  parameters: { layout: "padded" },
  decorators: [withThreadSpoolRoot],
  render: function Render({ width, ...args }: FeedNavigationStoryArgs) {
    // Storybook preview hooks must run in the story function, not a child component.
    const [, updateArgs] = useArgs<FeedNavigationStoryArgs>();
    return (
      <div style={{ inlineSize: width, maxInlineSize: "100%" }}>
        <FeedNavigation
          {...args}
          setSortBy={(sortBy) => updateArgs({ sortBy })}
          setPage={(page) => updateArgs({ page })}
          scrollToTopRef={null}
        />
      </div>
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

/** Room for every neighbour the pager draws. */
export const LongRange: Story = {
  args: { page: 10, totalPages: 40 },
};

/** Short of room beside the sort control, the pager drops neighbouring pages. */
export const FewerNeighbours: Story = {
  args: { page: 10, totalPages: 40, width: 400 },
};

/** Too narrow for five slots, the page is written out between the arrows. */
export const PageCounter: Story = {
  args: { page: 10, totalPages: 40, width: 340 },
};

/** At the narrowest, a long order's name is cut and the pager keeps its size. */
export const LongSortName: Story = {
  args: {
    sortOptions: [
      { value: "newest", label: "Most replies" },
      { value: "oldest", label: "Oldest" },
    ],
    page: 10,
    totalPages: 40,
    width: 220,
  },
};

/** Any number of orders sits behind the same button. */
export const ManySortOptions: Story = {
  args: {
    sortOptions: [
      { value: "newest", label: "Newest" },
      { value: "oldest", label: "Oldest" },
      { value: "most-replies", label: "Most replies" },
    ],
    page: 10,
    totalPages: 40,
  },
};

/** Four-digit pages widen the buttons, so each size holds fewer. */
export const FourDigitPages: Story = {
  args: { page: 4990, totalPages: 5000 },
};

/** The arc appears once a load has lasted long enough to notice. */
export const PagePending: Story = {
  args: { page: 6, totalPages: 12, pending: "page" },
};

export const SortPending: Story = {
  args: { sortBy: "oldest", totalPages: 12, pending: "sort" },
};
