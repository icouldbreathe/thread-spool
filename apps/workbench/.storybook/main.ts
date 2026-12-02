import type { StorybookConfig } from "@storybook/react-vite";

const config = {
  framework: { name: "@storybook/react-vite", options: { strictMode: true } },
  addons: ["@storybook/addon-docs", "@storybook/addon-a11y"],
  // The illustrations the sample comments show, served as /birds/*.svg in dev and in the build.
  staticDirs: [{ from: "../static/birds", to: "/birds" }],
  stories: [
    "../src/**/*.mdx",
    "../src/discussion/**/*.stories.tsx",
    // Folder names under src/components are the sidebar groups, so they carry its capitals.
    { directory: "../src/components", titlePrefix: "Components", files: "**/*.stories.tsx" },
    { directory: "../src/connected", titlePrefix: "Connected", files: "*.stories.tsx" },
  ],
  // The sidebar order: each name is followed by the order of its children.
  storySorts: [
    {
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
          ["RootCommentFormView", "ReplyFormView", "EditFormView", "DeleteForm", "FormHelpButton"],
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
  ],
} satisfies StorybookConfig;

export default config;
