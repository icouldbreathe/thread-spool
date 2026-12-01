import type { Preview } from "@storybook/react-vite";
import "@icouldbreathe/thread-spool/style.css";
import "../src/discussion/discussion.css";
import { hostBackgrounds } from "../src/discussion/backgrounds";

const preview = {
  initialGlobals: { backgrounds: { value: "paper" } },
  parameters: {
    layout: "fullscreen",
    controls: { expanded: true },
    backgrounds: { options: hostBackgrounds },
    options: {
      storySort: {
        order: [
          "Introduction",
          "Components",
          [
            "Comments",
            [
              "CommentCard",
              "CommentThread",
              "CommentHeader",
              "CommentFooter",
              "DefaultCommentContent",
              "CommentsLoading",
              "ReplyLoadMore",
            ],
            "Forms",
            ["Composer", "ReplyForm", "EditForm", "ComposerForm", "DeleteForm"],
            "Feedback",
            ["ErrorMessage", "StatusMessage"],
            "Navigation",
            "Primitives",
            "Session",
          ],
          "Discussion",
          [
            "Docs",
            "Playground",
            "Independent instances",
            "Stress test",
            "Theme",
            ["Palettes", "Light", "Dark"],
            "States",
            "Failures",
          ],
          "Experimental",
        ],
      },
    },
  },
} satisfies Preview;

export default preview;
