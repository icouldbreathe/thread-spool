import { useState } from "react";
import { useArgs } from "storybook/preview-api";
import { expect, fn, waitFor, within } from "storybook/test";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { DiscussionHarness } from "./DiscussionHarness";
import { defaultWorkbenchArgs, type WorkbenchArgs } from "./settings";
import type { FixtureEvent, FixtureViewer } from "../fixture/runtime.ts";

const requestEvent = fn().mockName("fixture request");
const observeDefault = (event: FixtureEvent) => requestEvent({ instanceId: "default", ...event });
const observeNight = (event: FixtureEvent) => requestEvent({ instanceId: "night", ...event });

function numberControl(
  name: string,
  category: string,
  min = 0,
  description = "",
): {
  name: string;
  description: string;
  control: { type: "number"; min: number; step: number };
  table: { category: string };
} {
  return { name, description, control: { type: "number", min, step: 1 }, table: { category } };
}
function toggle(
  name: string,
  category: string,
  description = "",
): {
  name: string;
  description: string;
  control: "boolean";
  table: { category: string };
} {
  return { name, description, control: "boolean", table: { category } };
}

const rebuild =
  "Rebuilds data, clears local input/cache/mutations and restores the story fixture setup.";
const meta = {
  title: "Workbench/Discussion",
  id: "workbench-discussion",
  args: defaultWorkbenchArgs,
  argTypes: {
    theme: {
      name: "Theme",
      control: "select",
      options: ["light", "night"],
      table: { category: "Appearance" },
    },
    width: {
      name: "Discussion width",
      control: "select",
      options: ["fluid", "320", "390", "640", "768"],
      table: { category: "Appearance" },
    },
    customAvatar: toggle("Custom avatar", "Appearance"),
    customClasses: toggle("Class overrides", "Appearance"),
    viewer: {
      name: "Viewer",
      control: "select",
      options: ["alice", "guest"],
      table: { category: "Viewer" },
    },
    allowAnonymous: toggle("Guest posting", "Viewer"),
    rootCount: numberControl("Root comments", "Data setup", 0, rebuild),
    replyCount: numberControl("Direct replies", "Data setup", 0, rebuild),
    nestedDepth: numberControl("Nested branch depth", "Data setup", 0, rebuild),
    mixedAuthors: toggle("Mixed authors", "Data setup", rebuild),
    deletedParent: toggle("Deleted parent", "Data setup", rebuild),
    includeRootTotal: toggle("Include root total", "Data setup", rebuild),
    delayMs: numberControl(
      "Request delay (ms)",
      "Requests",
      0,
      "Applies to operations started after this setting changes.",
    ),
    commentsPerPage: numberControl("Roots per page", "Pagination", 1),
    replyPreviewSize: numberControl("Reply preview size", "Pagination"),
    replyFetchSize: numberControl("Reply fetch size", "Pagination", 1),
    replyRevealIncrement: numberControl("Reply reveal increment", "Pagination", 1),
    maxReplyDepth: {
      name: "Maximum reply depth",
      control: "select",
      options: [null, 0, 1, 2, 3, 4, 5, 6, 10],
      description: "null means unlimited. Roots have depth zero.",
      table: { category: "Pagination" },
    },
    maxIndentationDepth: numberControl("Indentation depth", "Pagination"),
    maxCommentLength: numberControl("Comment length limit", "Content", 1),
    maxDisplayNameLength: numberControl("Guest name length limit", "Content", 1),
    inputMimeType: { name: "Input MIME type", control: "text", table: { category: "Content" } },
    commentsStaleTimeMs: numberControl("Comment freshness (ms)", "Freshness"),
    policyCacheTimeMs: numberControl("Policy freshness (ms)", "Freshness"),
  },
  render: function Render(args) {
    const [, updateArgs] = useArgs<WorkbenchArgs>();
    return (
      <DiscussionHarness
        {...args}
        instanceId="default"
        onViewerChange={(viewer) => updateArgs({ viewer })}
        onEvent={observeDefault}
      />
    );
  },
} satisfies Meta<WorkbenchArgs>;

export default meta;
type Story = StoryObj<typeof meta>;
export const Playground: Story = {};

function IndependentDiscussions({
  args,
  onViewerChange,
}: {
  args: WorkbenchArgs;
  onViewerChange(viewer: FixtureViewer): void;
}) {
  const [secondViewer, setSecondViewer] = useState<FixtureViewer>("guest");
  return (
    <div className="workbench-comparison">
      <DiscussionHarness
        {...args}
        instanceId="default"
        onViewerChange={onViewerChange}
        onEvent={observeDefault}
      />
      <DiscussionHarness
        {...defaultWorkbenchArgs}
        width={args.width}
        viewer={secondViewer}
        theme="night"
        customAvatar
        instanceId="night"
        onViewerChange={setSecondViewer}
        onEvent={observeNight}
      />
    </div>
  );
}

export const IndependentInstances: Story = {
  name: "Independent instances",
  render: function Render(args) {
    const [, updateArgs] = useArgs<WorkbenchArgs>();
    return (
      <IndependentDiscussions args={args} onViewerChange={(viewer) => updateArgs({ viewer })} />
    );
  },
};

export const FailedSubmissionAndRetry: Story = {
  name: "Failed submission and retry",
  args: { rootCount: 1, replyCount: 0, nestedDepth: 0, deletedParent: false },
  render: function Render(args) {
    const [, updateArgs] = useArgs<WorkbenchArgs>();
    return (
      <DiscussionHarness
        {...args}
        instanceId="default"
        onViewerChange={(viewer) => updateArgs({ viewer })}
        onEvent={observeDefault}
        initialFailure={{ target: "create", kind: "default" }}
      />
    );
  },
  play: async ({ canvas, userEvent, step }) => {
    const form = within(await canvas.findByRole("form", { name: "Comment form" }));
    const input = form.getByRole("textbox", { name: "Comment text" });
    const draft = "Retry this draft";
    await step("Submit a draft and preserve it after failure", async () => {
      await userEvent.type(input, draft);
      await userEvent.click(form.getByRole("button", { name: "Post" }));
      const error = await form.findByText("Fixture rejected this mutation. Please try again.");
      await waitFor(() => expect(error).toBeVisible());
      await expect(input).toHaveValue(draft);
    });
    await step("Retry the preserved draft", async () => {
      await userEvent.click(form.getByRole("button", { name: "Post" }));
      await expect(await canvas.findByText(draft, { exact: true })).toBeVisible();
      await waitFor(() => expect(input).toHaveValue(""));
      await expect(
        form.queryByText("Fixture rejected this mutation. Please try again."),
      ).not.toBeInTheDocument();
    });
  },
};

export const FailedRootReadAndRetry: Story = {
  name: "Failed root read and retry",
  args: { rootCount: 1, replyCount: 0, nestedDepth: 0, deletedParent: false },
  render: function Render(args) {
    const [, updateArgs] = useArgs<WorkbenchArgs>();
    return (
      <DiscussionHarness
        {...args}
        instanceId="default"
        onViewerChange={(viewer) => updateArgs({ viewer })}
        onEvent={observeDefault}
        initialFailure={{ target: "getRootComments", kind: "default" }}
      />
    );
  },
  play: async ({ canvas, userEvent, step }) => {
    const message = "Something went wrong while loading comments. Please try again.";
    await step("Show the failed comment read", async () => {
      await expect(await canvas.findByText(message)).toBeVisible();
    });
    await step("Retry loading comments", async () => {
      await userEvent.click(canvas.getByRole("button", { name: /Try again|Retry/i }));
      await expect(await canvas.findByText("Readable", { exact: false })).toBeVisible();
      await expect(canvas.queryByText(message)).not.toBeInTheDocument();
    });
  },
};

export const FailedReplyReadAndRetry: Story = {
  name: "Failed reply read and retry",
  args: { rootCount: 1, replyCount: 8, nestedDepth: 0, deletedParent: false },
  render: function Render(args) {
    const [, updateArgs] = useArgs<WorkbenchArgs>();
    return (
      <DiscussionHarness
        {...args}
        instanceId="default"
        onViewerChange={(viewer) => updateArgs({ viewer })}
        onEvent={observeDefault}
        initialFailure={{ target: "getReplies", kind: "default" }}
      />
    );
  },
  play: async ({ canvas, userEvent, step }) => {
    const preview = "Reply 1: open and collapsed branches align with avatars.";
    const message = "Something went wrong while loading replies. Please try again.";
    await step("Keep the preview when loading more replies fails", async () => {
      await expect(await canvas.findByText(preview)).toBeVisible();
      await userEvent.click(canvas.getByRole("button", { name: "Load more replies" }));
      await expect(await canvas.findByText(message)).toBeVisible();
      await expect(canvas.getByText(preview)).toBeVisible();
    });
    await step("Retry loading replies", async () => {
      await userEvent.click(canvas.getByRole("button", { name: "Try again" }));
      await expect(
        await canvas.findByText("Reply 4: open and collapsed branches align with avatars."),
      ).toBeVisible();
      await expect(canvas.queryByText(message)).not.toBeInTheDocument();
    });
  },
};
