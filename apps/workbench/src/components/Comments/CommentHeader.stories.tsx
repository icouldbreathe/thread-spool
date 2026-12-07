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
    showSignedInMark: true,
    showProfiles: true,
    profilePrefix: "icon",
    showGeneratedTag: true,
    showAuthorBadge: true,
    identityProviders: popularProviders,
  },
  argTypes: {
    comment: { control: false },
    discussionOwnerId: { control: false },
    defaultAuthenticatedAvatarUrl: { control: "text" },
    defaultGuestAvatarUrl: { control: "text" },
    showSignedInMark: { control: "boolean" },
    signedInMarkUrl: { control: "text" },
    showProfiles: { control: "boolean" },
    profilePrefix: { control: "inline-radio", options: ["icon", "at"] },
    showGeneratedTag: { control: "boolean" },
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
        profiles: [{ provider: "github", handle: "octocat" }],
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
                profiles: [{ provider, handle: "morgan.dev" }],
              },
            }}
          />
        </div>
      ))}
    </div>
  ),
});

/** "@" in place of the provider's logo. */
export const AtPrefix = meta.story({
  name: "At prefix",
  args: { discussionOwnerId: ownerId, profilePrefix: "at" },
});

const accountWithoutProfiles = {
  type: "authenticated",
  id: "account-without-profiles",
  displayName: "Sam Okafor",
} as const;

export const SeveralProfiles = meta.story({
  name: "Several profiles",
  args: {
    comment: {
      ...baseComment,
      author: {
        ...aliceAuthor,
        profiles: [
          { provider: "github", handle: "alice", url: "https://github.com/alice" },
          { provider: "gitlab", handle: "alice.m", url: "https://gitlab.com/alice.m" },
        ],
      },
    },
  },
});

/** An account with no profile gets two words made from its id. */
export const GeneratedTag = meta.story({
  name: "Generated tag",
  args: {
    discussionOwnerId: accountWithoutProfiles.id,
    comment: { ...baseComment, author: accountWithoutProfiles },
  },
});

export const BackendTag = meta.story({
  name: "Backend tag",
  args: {
    comment: { ...baseComment, author: { ...accountWithoutProfiles, tag: "Member since 2019" } },
  },
});

/** A lone name centres on the avatar. */
export const NameOnly = meta.story({
  name: "Name only",
  args: {
    discussionOwnerId: ownerId,
    showSignedInMark: false,
    showProfiles: false,
    showGeneratedTag: false,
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
