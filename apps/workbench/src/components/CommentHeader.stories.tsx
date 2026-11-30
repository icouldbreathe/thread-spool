import type { Meta, StoryObj } from "@storybook/react-vite";
import { CommentHeader } from "../../../../packages/thread-spool/src/react/ui/comments/card/CommentHeader";
import { baseComment, gitlabAuthor, guestAuthor } from "./componentComment";
import { withThreadSpoolRoot } from "./withThreadSpoolRoot";

const meta = {
  title: "Components/Comments/CommentHeader",
  component: CommentHeader,
  args: {
    comment: baseComment,
    showProviderBadge: true,
    showHandle: true,
    showAuthorBadge: true,
  },
  argTypes: {
    comment: { control: false },
    discussionOwner: { control: false },
    showProviderBadge: { control: "boolean" },
    showHandle: { control: "boolean" },
    showAuthorBadge: { control: "boolean" },
  },
  parameters: { layout: "centered" },
  decorators: [withThreadSpoolRoot],
} satisfies Meta<typeof CommentHeader>;

export default meta;
type Story = StoryObj<typeof meta>;

export const DiscussionAuthor: Story = {
  args: {
    discussionOwner: { provider: "github", id: "alice" },
  },
};

export const Guest: Story = {
  args: {
    comment: { ...baseComment, author: guestAuthor },
  },
};

export const OtherProvider: Story = {
  args: {
    comment: { ...baseComment, author: gitlabAuthor },
  },
};

const owner = { provider: "github", id: "alice" };

/** The handle is what tells apart two people who share a display name. */
export const HandleMatchingName: Story = {
  args: {
    comment: {
      ...baseComment,
      author: {
        type: "authenticated",
        displayName: "octocat",
        identity: { provider: "github", id: "octocat" },
      },
    },
  },
};

export const WithoutProviderBadge: Story = {
  args: { discussionOwner: owner, showProviderBadge: false },
};

/** With no handle before it, the Author mark drops its dot. */
export const WithoutHandle: Story = {
  args: { discussionOwner: owner, showHandle: false },
};

export const WithoutAuthorBadge: Story = {
  args: { discussionOwner: owner, showAuthorBadge: false },
};

/** A lone name centres on the avatar. */
export const NameOnly: Story = {
  args: {
    discussionOwner: owner,
    showProviderBadge: false,
    showHandle: false,
    showAuthorBadge: false,
  },
};
