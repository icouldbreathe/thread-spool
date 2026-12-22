import preview from "#.storybook/preview";
import CommentsLoading from "@/react/ui/comments/CommentsLoading";
import { withThreadSpoolRoot } from "../withThreadSpoolRoot";

const meta = preview.meta({
  component: CommentsLoading,
  tags: ["autodocs"],
  args: { count: 1, showSort: false },
  argTypes: {
    count: { control: { type: "number", min: 1, step: 1 } },
    showSort: { control: "boolean" },
  },
  parameters: { layout: "padded" },
  decorators: [withThreadSpoolRoot],
});

export const Skeleton = meta.story();

/** The feed's first load with more than one sort order. */
export const SkeletonList = meta.story({
  name: "Skeleton list",
  args: { count: 3, showSort: true },
});
