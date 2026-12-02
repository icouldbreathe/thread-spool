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
              "CommentHeader",
              "CommentFooter",
              "DefaultCommentContent",
              "CommentsLoading",
              "EmptyFeed",
              "ReplyLoadMore",
            ],
            "Forms",
            [
              "RootCommentFormView",
              "ReplyFormView",
              "EditFormView",
              "DeleteForm",
              "FormHelpButton",
            ],
            "Feedback",
            ["ErrorMessage"],
            "Navigation",
            "Primitives",
            ["PersonAvatar", "WaitingAvatar", "LoadingIndicator", "Button", "Icons"],
            "Session",
          ],
          "Connected",
          ["CommentCard", "CommentThread", "Composer"],
          "Pages",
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
