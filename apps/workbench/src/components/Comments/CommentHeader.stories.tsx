import type { Meta, StoryObj } from "@storybook/react-vite";
import { CommentHeader } from "@/react/ui/comments/card/CommentHeader";
import { fixtureAvatar } from "../../fixture/data";
import { aliceAuthor, baseComment, gitlabAuthor, guestAuthor } from "../componentComment";
import { withThreadSpoolRoot } from "../withThreadSpoolRoot";

const meta = {
  component: CommentHeader,
  tags: ["autodocs"],
  args: {
    comment: baseComment,
    showProviderBadge: true,
    showHandle: true,
    showAuthorBadge: true,
  },
  argTypes: {
    comment: { control: false },
    discussionOwner: { control: false },
    defaultAuthenticatedAvatarUrl: { control: "text" },
    defaultGuestAvatarUrl: { control: "text" },
    showProviderBadge: { control: "boolean" },
    showHandle: { control: "boolean" },
    showAuthorBadge: { control: "boolean" },
  },
  parameters: { layout: "centered" },
  decorators: [withThreadSpoolRoot],
} satisfies Meta<typeof CommentHeader>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const DiscussionAuthor: Story = {
  name: "Discussion author",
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
  name: "Other provider",
  args: {
    comment: { ...baseComment, author: gitlabAuthor },
  },
};

export const Picture: Story = {
  args: { comment: { ...baseComment, author: { ...aliceAuthor, avatarUrl: fixtureAvatar } } },
};

/** A picture that cannot load gives way to the initial. */
export const FailedPicture: Story = {
  name: "Failed picture",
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
  name: "Guest picture",
  args: { comment: { ...baseComment, author: { ...guestAuthor, avatarUrl: guestPicture } } },
};

/** The host's default stands in for a picture that is missing or fails. */
export const HostDefaultPicture: Story = {
  name: "Host default picture",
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
  name: "Handle matching name",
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

/** A host's logo, here a plain shape, drawn in the grey of the other marks. */
export const HostProviderIcon: Story = {
  name: "Host provider icon",
  args: {
    comment: { ...baseComment, author: gitlabAuthor },
    identityProviders: {
      gitlab: {
        label: "GitLab",
        iconUrl: `data:image/svg+xml,${encodeURIComponent(
          '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M10 0 20 10 10 20 0 10z"/></svg>',
        )}`,
      },
    },
  },
};

// Logos from Simple Icons (simpleicons.org), supplied as a host would supply its
// own. The version is the last line with Slack's.
const simpleIcon = (slug: string) =>
  `https://cdn.jsdelivr.net/npm/simple-icons@15.22.0/icons/${slug}.svg`;
// Email is no brand and has no logo there, so the story draws an envelope.
const envelopeIcon = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M2 3h20a2 2 0 0 1 2 2v.5L12 13 0 5.5V5a2 2 0 0 1 2-2zM0 8l12 7.5L24 8v11a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2z"/></svg>',
)}`;
const popularProviders = {
  google: { label: "Google", iconUrl: simpleIcon("google") },
  github: { label: "GitHub", iconUrl: simpleIcon("github") },
  gitlab: { label: "GitLab", iconUrl: simpleIcon("gitlab") },
  facebook: { label: "Facebook", iconUrl: simpleIcon("facebook") },
  x: { label: "X", iconUrl: simpleIcon("x") },
  apple: { label: "Apple", iconUrl: simpleIcon("apple") },
  slack: { label: "Slack", iconUrl: simpleIcon("slack") },
  email: { label: "Email", iconUrl: envelopeIcon },
};

/** Host logos for popular providers, to compare their shapes and weight. */
export const PopularProviderIcons: Story = {
  name: "Popular provider icons",
  args: { identityProviders: popularProviders },
  render: (args) => (
    // As in Shades, each header takes its own box.
    <div style={{ display: "grid", gap: "1rem" }}>
      {Object.entries(popularProviders).map(([provider, { label }]) => (
        <div key={provider}>
          <CommentHeader
            {...args}
            comment={{
              ...baseComment,
              author: {
                type: "authenticated",
                displayName: label,
                identity: { provider, id: "morgan.dev" },
              },
            }}
          />
        </div>
      ))}
    </div>
  ),
};

export const WithoutProviderBadge: Story = {
  name: "Without provider badge",
  args: { discussionOwner: owner, showProviderBadge: false },
};

/** With no handle before it, the Author mark drops its dot. */
export const WithoutHandle: Story = {
  name: "Without handle",
  args: { discussionOwner: owner, showHandle: false },
};

export const WithoutAuthorBadge: Story = {
  name: "Without author badge",
  args: { discussionOwner: owner, showAuthorBadge: false },
};

/** A lone name centres on the avatar. */
export const NameOnly: Story = {
  name: "Name only",
  args: {
    discussionOwner: owner,
    showProviderBadge: false,
    showHandle: false,
    showAuthorBadge: false,
  },
};

export const NarrowColumn: Story = {
  name: "Narrow column",
  args: { discussionOwner: owner },
  render: (args) => (
    <div style={{ inlineSize: "14rem" }}>
      <CommentHeader {...args} />
    </div>
  ),
};
