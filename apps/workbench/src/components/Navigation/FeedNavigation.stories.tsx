import preview from "#.storybook/preview";
import type { ComponentProps } from "react";
import { useArgs } from "storybook/preview-api";
import FeedNavigation from "@/react/ui/navigation/FeedNavigation";
import { withThreadSpoolRoot } from "../withThreadSpoolRoot";

// The component's props and the width the story gives it. The render supplies the handlers
// and the scroll target, so they are no controls.
type FeedNavigationStoryArgs = ComponentProps<typeof FeedNavigation> & {
  /** The room the navigation is given; unset fills the story. */
  width?: number;
};

const meta = preview.type<{ args: FeedNavigationStoryArgs }>().meta({
  component: FeedNavigation,
  tags: ["autodocs"],
  // `render` supplies the handlers and the scroll ref, so the type leaves every prop optional
  // for the stories.
  args: {
    sortBy: "newest",
    page: 1,
    totalPages: 3,
  } as Partial<FeedNavigationStoryArgs>,
  argTypes: {
    sortOptions: {
      control: "object",
      // react-docgen cannot read `readonly CommentSortOption[]` and shows `unknown`.
      table: { type: { summary: "readonly CommentSortOption[]" } },
    },
    sortBy: { control: "text" },
    page: { control: { type: "number", min: 1, step: 1 } },
    totalPages: { control: { type: "number", min: 1, step: 1 } },
    hasNextPage: { control: "boolean" },
    pending: { control: "radio", options: [undefined, "sort", "page"] },
    width: { control: { type: "range", min: 220, max: 600, step: 4 } },
    setSortBy: { control: false },
    setPage: { control: false },
    scrollToTopRef: { control: false },
    className: { control: false },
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
});

export const FewPages = meta.story({ name: "Default" });

export const ManyPages = meta.story({
  name: "Many pages",
  args: { page: 6, totalPages: 12 },
});

export const LastPage = meta.story({
  name: "Last page",
  args: { page: 12, totalPages: 12 },
});

export const UnknownTotal = meta.story({
  name: "Unknown total",
  args: { page: 3, totalPages: undefined, hasNextPage: true },
});

/** Room for every neighbour the pager draws. */
export const LongRange = meta.story({
  name: "Long range",
  args: { page: 10, totalPages: 40 },
});

/** Short of room beside the sort control, the pager drops neighbouring pages. */
export const FewerNeighbours = meta.story({
  name: "Fewer neighbours",
  args: { page: 10, totalPages: 40, width: 400 },
});

/** Too narrow for five slots, the page is written out between the arrows. */
export const PageCounter = meta.story({
  name: "Page counter",
  args: { page: 10, totalPages: 40, width: 340 },
});

/** At the narrowest, a long order's name is cut and the pager keeps its size. */
export const LongSortName = meta.story({
  name: "Long sort name",
  args: {
    sortOptions: [
      { value: "newest", label: "Most replies" },
      { value: "oldest", label: "Oldest" },
    ],
    page: 10,
    totalPages: 40,
    width: 220,
  },
});

/** Any number of orders sits behind the same button. */
export const ManySortOptions = meta.story({
  name: "Many sort options",
  args: {
    sortOptions: [
      { value: "newest", label: "Newest" },
      { value: "oldest", label: "Oldest" },
      { value: "most-replies", label: "Most replies" },
    ],
    page: 10,
    totalPages: 40,
  },
});

/** Four-digit pages widen the buttons, so each size holds fewer. */
export const FourDigitPages = meta.story({
  name: "Four-digit pages",
  args: { page: 4990, totalPages: 5000 },
});

/** The arc appears once a load has lasted long enough to notice. */
export const PagePending = meta.story({
  name: "Page pending",
  args: { page: 6, totalPages: 12, pending: "page" },
});

export const SortPending = meta.story({
  name: "Sort pending",
  args: { sortBy: "oldest", totalPages: 12, pending: "sort" },
});
