import type { Meta, StoryObj } from "@storybook/react-vite";
import { CommentHeader } from "@/react/ui/comments/card/CommentHeader";
import { longName } from "../../fixture/datasets/edgeCases";
import { popularProviders } from "../../fixture/providers";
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
    identityProviders: popularProviders,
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

const owner = { provider: "github", id: "alice" };

/** Edge case: the handle is what tells apart two people who share a display name. */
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

/** With no handle before it, the Author mark drops its dot. */
export const WithoutHandle: Story = {
  name: "Without handle",
  args: { discussionOwner: owner, showHandle: false },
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

/** Edge case: a narrow column and a display name with no break opportunities. */
export const NarrowColumn: Story = {
  name: "Narrow column",
  args: {
    discussionOwner: owner,
    comment: { ...baseComment, author: { ...aliceAuthor, displayName: longName } },
  },
  render: (args) => (
    <div style={{ inlineSize: "14rem" }}>
      <CommentHeader {...args} />
    </div>
  ),
};
