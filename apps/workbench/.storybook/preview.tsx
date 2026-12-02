import type { Preview } from "@storybook/react-vite";
import "@icouldbreathe/thread-spool/style.css";
import "../src/discussion/discussion.css";
import { hostBackgrounds } from "../src/discussion/backgrounds";
import { palettes } from "../src/discussion/palettes";

const preview = {
  globalTypes: {
    palette: {
      description: "A ready-made palette, applied to every story",
      toolbar: {
        title: "Palette",
        icon: "paintbrush",
        dynamicTitle: true,
        items: [
          { value: "none", title: "None" },
          ...Object.entries(palettes).map(([value, { name }]) => ({ value, title: name })),
        ],
      },
    },
  },
  initialGlobals: { backgrounds: { value: "paper" }, palette: "none" },
  parameters: {
    // Violations show as warnings in the Accessibility panel; nothing runs them as tests yet.
    a11y: { test: "todo" },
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
          ["Docs", "Palettes", "Playground", "Independent instances", "Failures"],
          "Experimental",
        ],
      },
    },
  },
} satisfies Preview;

export default preview;
