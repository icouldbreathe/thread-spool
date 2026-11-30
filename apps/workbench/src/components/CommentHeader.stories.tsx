import type { Meta, StoryObj } from "@storybook/react-vite";
import { CommentHeader } from "../../../../packages/thread-spool/src/react/ui/comments/card/CommentHeader";
import { fixtureAvatar } from "../fixture/data.ts";
import { aliceAuthor, baseComment, gitlabAuthor, guestAuthor } from "./componentComment";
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

export const Picture: Story = {
  args: { comment: { ...baseComment, author: { ...aliceAuthor, avatarUrl: fixtureAvatar } } },
};

/** A picture that cannot load gives way to the initial. */
export const FailedPicture: Story = {
  args: {
    comment: {
      ...baseComment,
      author: { ...aliceAuthor, avatarUrl: "data:image/png;base64," },
    },
  },
};

/** One name for each shade a signed-in avatar can take, then a guest. */
export const Shades: Story = {
  render: (args) => {
    const names = [
      "Priya Raman",
      "Ada Lovelace",
      "Lena Fischer",
      "Jonas Wirth",
      "Morgan deVries",
      "Zoe Martin",
    ];
    const authors = [...names.map((displayName) => ({ ...aliceAuthor, displayName })), guestAuthor];
    // A header places itself in its parent grid's first row, so each takes its own box.
    return (
      <div style={{ display: "grid", gap: "1rem" }}>
        {authors.map((author) => (
          <div key={author.displayName}>
            <CommentHeader {...args} comment={{ ...baseComment, author }} />
          </div>
        ))}
      </div>
    );
  },
};

// Example drawings from DiceBear (dicebear.com), unlike anything the library draws.
const guestPicture = "https://api.dicebear.com/9.x/lorelei/svg?seed=Guest&backgroundColor=d1d4f9";
const memberDefault = "https://api.dicebear.com/9.x/shapes/svg?seed=member";

/** A guest's own picture, which only the host can supply. */
export const GuestPicture: Story = {
  args: { comment: { ...baseComment, author: { ...guestAuthor, avatarUrl: guestPicture } } },
};

/** The host's default stands in for a picture that is missing or fails. */
export const HostDefaultPicture: Story = {
  args: {
    comment: {
      ...baseComment,
      author: { ...aliceAuthor, avatarUrl: "data:image/png;base64," },
    },
    defaultAuthenticatedAvatarUrl: memberDefault,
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
