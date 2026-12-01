import type { Meta, StoryObj } from "@storybook/react-vite";
import type { AvatarProps } from "@icouldbreathe/thread-spool";
import { CommentHeader } from "../../../../packages/thread-spool/src/react/ui/comments/card/CommentHeader";
import { baseComment, gitlabAuthor, guestAuthor } from "./componentComment";
import { withThreadSpoolRoot } from "./withThreadSpoolRoot";

function StoryAvatar({ author, size }: AvatarProps) {
  return (
    <span
      aria-hidden="true"
      style={{
        display: "inline-flex",
        flexShrink: 0,
        alignItems: "center",
        justifyContent: "center",
        inlineSize: size,
        blockSize: size,
        borderRadius: "50%",
        background: "#2563eb",
        color: "#fff",
        fontWeight: 700,
      }}
    >
      {author.displayName.slice(0, 1)}
    </span>
  );
}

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
    Avatar: { control: false },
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

export const CustomAvatar: Story = {
  args: {
    discussionOwner: { provider: "github", id: "alice" },
  },
  render: (args) => <CommentHeader {...args} Avatar={StoryAvatar} />,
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
