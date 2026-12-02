import preview from "#.storybook/preview";
import EmptyFeed from "@/react/ui/comments/EmptyFeed";
import { withThreadSpoolRoot } from "../withThreadSpoolRoot";

const meta = preview.meta({
  component: EmptyFeed,
  tags: ["autodocs"],
  args: { variant: "discussion" },
  argTypes: { variant: { control: "radio", options: ["discussion", "page"] } },
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component:
          "What the feed shows in place of its list. The Playground shows it at 0 root comments.",
      },
    },
  },
  decorators: [withThreadSpoolRoot],
});

/** No comments at all: a face waits where the first comment's avatar will sit. */
export const NoCommentsYet = meta.story({ name: "No comments yet" });

/** A later page with nothing left on it, for example after its last comment was deleted. */
export const EmptyPage = meta.story({ name: "Empty page", args: { variant: "page" } });
