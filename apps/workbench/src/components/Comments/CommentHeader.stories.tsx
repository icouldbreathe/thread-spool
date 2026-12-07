import preview from "#.storybook/preview";
import { CommentHeader } from "@/react/ui/comments/card/CommentHeader";
import { longName } from "../../fixture/datasets/edgeCases";
import { popularProviders } from "../../fixture/providers";
import { aliceAuthor, baseComment, gitlabAuthor, guestAuthor } from "../componentComment";
import { withThreadSpoolRoot } from "../withThreadSpoolRoot";

const meta = preview.meta({
  component: CommentHeader,
  tags: ["autodocs"],
  args: {
    comment: baseComment,
    showProviderBadge: true,
    providerBadgePlacement: "name",
    showHandle: true,
    showAuthorBadge: true,
    identityProviders: popularProviders,
  },
  argTypes: {
    comment: { control: false },
    discussionOwnerId: { control: false },
    defaultAuthenticatedAvatarUrl: { control: "text" },
    defaultGuestAvatarUrl: { control: "text" },
    showProviderBadge: { control: "boolean" },
    providerBadgePlacement: { control: "inline-radio", options: ["handle", "name"] },
    showHandle: { control: "boolean" },
    showAuthorBadge: { control: "boolean" },
  },
  parameters: { layout: "centered" },
  decorators: [withThreadSpoolRoot],
});

export const Default = meta.story();

export const DiscussionAuthor = meta.story({
  name: "Discussion author",
  args: {
    discussionOwnerId: "alice",
  },
});

export const Guest = meta.story({
  args: {
    comment: { ...baseComment, author: guestAuthor },
  },
});

export const OtherProvider = meta.story({
  name: "Other provider",
  args: {
    comment: { ...baseComment, author: gitlabAuthor },
  },
});

const ownerId = "alice";

/** Edge case: the handle is what tells apart two people who share a display name. */
export const HandleMatchingName = meta.story({
  name: "Handle matching name",
  args: {
    comment: {
      ...baseComment,
      author: {
        type: "authenticated",
        id: "account-octocat",
        displayName: "octocat",
        signIn: { provider: "github", handle: "octocat" },
      },
    },
  },
});

/** A host's logo, here a plain shape, drawn in the grey of the other marks. */
export const HostProviderIcon = meta.story({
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
});

/** Host logos for popular providers, to compare their shapes and weight. */
export const PopularProviderIcons = meta.story({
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
                id: "morgan.dev",
                displayName: label,
                signIn: { provider, handle: "morgan.dev" },
              },
            }}
          />
        </div>
      ))}
    </div>
  ),
});

/** The mark in place of the handle's "@", before the handle. */
export const ProviderBeforeHandle = meta.story({
  name: "Provider before handle",
  args: { discussionOwnerId: ownerId, providerBadgePlacement: "handle" },
});

/** With no handle before it, the Author mark drops its dot. */
export const WithoutHandle = meta.story({
  name: "Without handle",
  args: { discussionOwnerId: ownerId, showHandle: false },
});

/** A lone name centres on the avatar. */
export const NameOnly = meta.story({
  name: "Name only",
  args: {
    discussionOwnerId: ownerId,
    showProviderBadge: false,
    showHandle: false,
    showAuthorBadge: false,
  },
});

/** Edge case: a narrow column and a display name with no break opportunities. */
export const NarrowColumn = meta.story({
  name: "Narrow column",
  args: {
    discussionOwnerId: ownerId,
    comment: { ...baseComment, author: { ...aliceAuthor, displayName: longName } },
  },
  render: (args) => (
    <div style={{ inlineSize: "14rem" }}>
      <CommentHeader {...args} />
    </div>
  ),
});
