import preview from "#.storybook/preview";
import { fn } from "storybook/test";
import { ReplyLoadMore } from "@/react/ui/comments/thread/ReplyLoadMore";
import { withThreadSpoolRoot } from "../withThreadSpoolRoot";

const meta = preview.meta({
  component: ReplyLoadMore,
  tags: ["autodocs"],
  args: {
    hasMore: true,
    loading: false,
    errorMessage: null,
    onLoadMore: fn(),
    onRetry: fn(),
  },
  argTypes: {
    hasMore: { control: "boolean" },
    loading: { control: "boolean" },
    errorMessage: { control: "text" },
    onLoadMore: { control: false },
    onRetry: { control: false },
  },
  parameters: { layout: "centered" },
  decorators: [withThreadSpoolRoot],
});

export const LoadMore = meta.story({ name: "Default" });

export const Loading = meta.story({
  args: { loading: true },
});

export const Error = meta.story({
  args: {
    errorMessage: "We couldn’t load replies. Please try again.",
  },
});
