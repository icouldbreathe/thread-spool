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
  },
  argTypes: {
    comment: { control: false },
    discussionOwner: { control: false },
    Avatar: { control: false },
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
