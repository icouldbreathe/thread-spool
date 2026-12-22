import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ThreadSpoolConfig } from "@/index";
import { alice, bob, openDiscussion, type ThreadSpec } from "./helpers/openDiscussion";

type LiveThread = Exclude<ThreadSpec, { deleted: true }>;
type Author = LiveThread["author"];

const guest: Author = { kind: "guest", displayName: "Visitor" };
const github = { provider: "github", handle: "octocat", url: "https://github.com/octocat" };
const gitlab = { provider: "gitlab", handle: "mona.l" };

const identityProviders = {
  github: { label: "GitHub", iconUrl: "/icons/github.svg" },
  gitlab: { label: "GitLab" },
};

/** Opens a discussion with one comment, which says Hello unless told otherwise. */
const openComment = (
  comment: Partial<LiveThread>,
  options: Omit<Parameters<typeof openDiscussion>[0], "comments"> = {},
) =>
  openDiscussion({
    comments: { one: { author: bob, ago: "5m", body: "Hello", ...comment } },
    ...options,
  });

const openBy = (author: Author, config?: ThreadSpoolConfig) => openComment({ author }, { config });

const articles = () => screen.getAllByRole("article");
const signedInMark = () => screen.queryByRole("img", { name: "Signed in" });
const generatedTags = () =>
  screen.queryAllByTitle("Automatic nickname").map((tag) => tag.textContent);
const picture = (article = articles()[0]!) =>
  article.querySelector(".thread-spool-avatar")!.firstElementChild!;
/** A logo or mark is drawn as a mask, so that it takes the text's colour. */
const maskIn = (icon: HTMLElement) => (icon.firstElementChild as HTMLElement).style.maskImage;

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("names and marks", () => {
  it("a comment and its actions are named after the author", async () => {
    await openDiscussion({
      comments: {
        one: { author: alice, ago: "5m", body: "Hello" },
        gone: { deleted: true, ago: "6m", replies: [{ author: bob, ago: "5m", body: "Reply" }] },
      },
      viewer: { account: alice, moderator: true },
    });
    const comment = screen.getByRole("article", { name: "Alice" });
    for (const name of ["Reply", "Edit", "Delete"])
      expect(within(comment).getByRole("button", { name })).toHaveAccessibleDescription("Alice");
    expect(screen.getByRole("article", { name: "Deleted comment" })).toBeVisible();
  });

  it("a signed-in author has a mark after the name", async () => {
    await openBy(bob);
    expect(signedInMark()).toHaveAttribute("title", "Signed in");
    expect(screen.getByText("Bob").nextElementSibling).toBe(signedInMark());
  });

  it("the host can swap the signed-in mark, or turn it off", async () => {
    const { change } = await openBy(bob, { signedInMarkUrl: "/icons/member.svg" });
    expect(maskIn(signedInMark()!)).toBe('url("/icons/member.svg")');

    await change({ config: { showSignedInMark: false } });
    expect(signedInMark()).toBeNull();
  });

  it("a guest has no mark, profile or tag", async () => {
    await openBy(guest);
    expect(screen.queryByRole("img")).toBeNull();
    expect(screen.queryByRole("link")).toBeNull();
    expect(generatedTags()).toEqual([]);
  });

  it.each([
    ["the owner's account", "bob", 1],
    ["another account", "alice", 0],
    ["the author's name", "Bob", 0],
    ["the author's handle", "octocat", 0],
  ])("the Author mark follows the account id: %s", async (_case, discussionOwnerId, marks) => {
    const author = { ...bob, profiles: [github] };
    await openComment({ author }, { discussionOwnerId });
    expect(screen.queryAllByText("Author")).toHaveLength(marks);
  });

  it("the Author mark is not for a guest, and the host can turn it off", async () => {
    const { change } = await openDiscussion({
      comments: {
        guest: { author: { kind: "guest", displayName: "bob" }, ago: "5m", body: "By a guest" },
        owner: { author: bob, ago: "6m", body: "By the owner" },
      },
      discussionOwnerId: "bob",
    });
    expect(within(articles()[0]!).queryByText("Author")).toBeNull();
    expect(within(articles()[1]!).getByText("Author")).toBeVisible();

    await change({ config: { showAuthorBadge: false } });
    expect(screen.queryByText("Author")).toBeNull();
  });
});

describe("profiles and tags", () => {
  it.each([
    ["all", ["mona.l", "octocat"]],
    ["first", ["mona.l"]],
    ["none", []],
  ] as const)("the host chooses which profiles show: %s", async (profiles, handles) => {
    await openBy({ ...bob, profiles: [gitlab, github] }, { profiles });
    expect(screen.queryAllByText(/^(mona\.l|octocat)$/).map((each) => each.textContent)).toEqual(
      handles,
    );
    expect(generatedTags()).toHaveLength(profiles === "none" ? 1 : 0);
  });

  it("a profile with a URL is a link that opens apart from this page", async () => {
    await openBy({ ...bob, profiles: [gitlab, github] }, { identityProviders });
    const link = screen.getByRole("link");
    expect(link).toHaveTextContent("octocat");
    expect(link).toHaveAttribute("href", github.url);
    expect(link).toHaveAttribute("title", "octocat on GitHub");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link.getAttribute("rel")).toContain("noopener");
    expect(screen.getByText("mona.l").closest("a")).toBeNull();
    // A handle reads left to right, whatever the language around it.
    expect(screen.getByText("octocat")).toHaveAttribute("dir", "ltr");
  });

  it.each([
    ["listed with a logo", github, "GitHub", 'url("/icons/github.svg")'],
    ["listed without one", gitlab, "GitLab", null],
    ["not listed", { provider: "acme", handle: "bob" }, "acme", null],
  ])("a profile leads with its provider: %s", async (_case, profile, name, logo) => {
    await openBy({ ...bob, profiles: [profile] }, { identityProviders });
    const icon = screen.getByRole("img", { name });
    if (logo) expect(maskIn(icon)).toBe(logo);
    else expect(icon.querySelector("svg")).not.toBeNull();
    expect(icon.nextElementSibling).toHaveTextContent(profile.handle);
  });

  it("without a profile there is a tag: the backend's, or a generated one", async () => {
    const { change } = await openDiscussion({
      comments: {
        sent: { author: { ...alice, tag: "Since 2019" }, ago: "5m", body: "One" },
        none: { author: { ...bob, id: "account-7" }, ago: "6m", body: "Two" },
        profile: { author: { ...bob, tag: "Unseen", profiles: [github] }, ago: "7m", body: "3" },
      },
    });
    expect(screen.getByText("Since 2019")).toBeVisible();
    expect(generatedTags()).toEqual(["#dandy-cat"]);
    expect(screen.queryByText("Unseen")).toBeNull();
    expect(document.body).not.toHaveTextContent("account-7");

    await change({ config: { showGeneratedTag: false } });
    expect(screen.getByText("Since 2019")).toBeVisible();
    expect(generatedTags()).toEqual([]);
  });

  it("an account keeps its tag and shade when it is renamed", async () => {
    await openDiscussion({
      comments: {
        before: { author: bob, ago: "5m", body: "One" },
        after: { author: { ...bob, displayName: "Robert" }, ago: "6m", body: "Two" },
        other: { author: alice, ago: "7m", body: "Three" },
      },
    });
    const [before, after, other] = generatedTags();
    expect(after).toBe(before);
    expect(other).not.toBe(before);
    const shades = articles().map((each) => picture(each).getAttribute("data-shade"));
    expect(shades[0]).not.toBeNull();
    expect(shades[1]).toBe(shades[0]);
  });
});

describe("pictures", () => {
  const own = "https://example.com/own.png";
  const defaults = {
    defaultAuthenticatedAvatarUrl: "https://example.com/member.png",
    defaultGuestAvatarUrl: "https://example.com/guest.png",
  };

  it.each([
    ["signed-in author", bob, defaults.defaultAuthenticatedAvatarUrl, "B"],
    ["guest", guest, defaults.defaultGuestAvatarUrl, ""],
  ])(
    "a %s has their own, then the host's, then the library's",
    async (_who, author, next, initial) => {
      await openBy({ ...author, avatarUrl: own }, defaults);
      expect(picture()).toHaveAttribute("src", own);
      fireEvent.error(picture());
      expect(picture()).toHaveAttribute("src", next);
      fireEvent.error(picture());

      // An initial, or a silhouette for a guest.
      expect(picture().tagName).toBe("SPAN");
      expect(picture().textContent).toBe(initial);
      expect(picture().querySelector("svg") !== null).toBe(initial === "");
    },
  );

  it("a new picture is tried after an old one failed", async () => {
    const { adapter } = await openBy({ ...bob, avatarUrl: own });
    fireEvent.error(picture());
    expect(picture().tagName).toBe("SPAN");

    const { getRoots } = adapter;
    adapter.getRoots = async (params) =>
      JSON.parse(JSON.stringify(await getRoots(params)).replace("own.png", "new.png"));
    fireEvent.change(screen.getByRole("combobox"), { target: { value: "oldest" } });
    await waitFor(() => expect(picture()).toHaveAttribute("src", "https://example.com/new.png"));
  });

  it("are left out for screen readers", async () => {
    await openBy({ ...bob, avatarUrl: own }, { showSignedInMark: false });
    expect(screen.queryByRole("img")).toBeNull();
    fireEvent.error(picture());
    expect(picture()).toHaveAttribute("aria-hidden", "true");
  });
});

describe("times", () => {
  const now = new Date("2026-06-15T12:00:00Z");
  const full = (time: string) => new Date(time).toLocaleString("en");
  const time = () => document.querySelector("time")!;
  const footer = () => time().parentElement!;

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"], now });
  });

  it.each([
    ["-1h", "a moment ago"],
    ["59s", "a moment ago"],
    ["1m", "1 minute ago"],
    ["59m", "59 minutes ago"],
    ["23h", "23 hours ago"],
    ["1d", "Jun 14"],
    ["365d", "Jun 15, 2025"],
  ] as const)("a comment posted %s before now says %s", async (ago, text) => {
    await openComment({ ago });
    expect(footer()).toHaveTextContent(text);
    expect(footer()).not.toHaveTextContent("Edited");
  });

  it("hovering shows the time in full", async () => {
    await openComment({ ago: "2h" });
    expect(footer().title).toBe(`Posted at ${full("2026-06-15T10:00:00Z")}`);
    expect(time()).toHaveAttribute("datetime", "2026-06-15T10:00:00.000Z");
  });

  it("an edited comment shows the time of the edit, and both on hover", async () => {
    await openComment({ ago: "2h", edited: "1h" });
    expect(footer()).toHaveTextContent("Edited 1 hour ago");
    expect(time()).toHaveAttribute("datetime", "2026-06-15T11:00:00.000Z");
    expect(footer().title).toBe(
      `Edited at ${full("2026-06-15T11:00:00Z")}\nPosted at ${full("2026-06-15T10:00:00Z")}`,
    );
  });

  it("an edit time that is the posting time is no edit", async () => {
    await openComment({ ago: "2h", edited: "2h" });
    expect(footer()).toHaveTextContent(/^2 hours ago/);
    expect(footer().title).toBe(`Posted at ${full("2026-06-15T10:00:00Z")}`);
  });

  it("a comment whose date cannot be read shows the date as sent", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { adapter } = await openComment({});
    const { getRoots } = adapter;
    adapter.getRoots = async (params) => {
      const page = structuredClone(await getRoots(params));
      for (const node of page.items)
        if (node.kind === "comment") node.view.comment.timestamps.createdAt = "last Tuesday";
      return page;
    };
    fireEvent.change(screen.getByRole("combobox"), { target: { value: "oldest" } });

    expect(await screen.findByText("last Tuesday")).toBeVisible();
    expect(screen.getByText("Hello")).toBeVisible();
    expect(footer().title).toBe("Posted at last Tuesday");
    expect(time()).not.toHaveAttribute("datetime");
  });

  it("does not move on while the page is open", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true, now });
    await openComment({ ago: "10s" });
    act(() => vi.advanceTimersByTime(30 * 60_000));
    expect(footer()).toHaveTextContent("a moment ago");
  });
});

describe("text", () => {
  const markup = '<img src="x"><b>Bold</b>\nand a second line';
  const text = () => document.querySelector(".thread-spool-prose")!;

  it("HTML from the backend is shown in place of the source", async () => {
    await openComment({ body: { source: "The source", rendered: "<p>Some <b>bold</b> text</p>" } });
    expect(text().querySelector("p b")).toHaveTextContent("bold");
    expect(screen.queryByText("The source")).toBeNull();
  });

  it.each(["text/plain", "text/markdown"] as const)(
    "without HTML the %s source is shown as typed, tags and all",
    async (mimeType) => {
      await openComment({ body: { source: markup, mimeType, rendered: null } });
      expect(text().textContent).toBe(markup);
      expect(text().querySelector("img, b")).toBeNull();
    },
  );

  it.each(["", " \n "])("empty HTML (%j) is said to be empty", async (rendered) => {
    await openComment({ body: { source: "The source", rendered } });
    expect(screen.getByText("This comment has no visible content.")).toBeVisible();
    expect(screen.queryByText("The source")).toBeNull();
  });

  it("the host can draw the text", async () => {
    await openComment(
      {},
      { components: { CommentContent: ({ comment }) => <i>Host: {comment.body.source.value}</i> } },
    );
    expect(screen.getByText("Host: Hello")).toBeVisible();
    expect(screen.queryByText("Hello")).toBeNull();
  });
});

describe("a long comment", () => {
  let lineHeight: HTMLStyleElement;
  /** jsdom does no layout, so every comment is given this many lines. */
  const setLines = (lines: number) =>
    vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockReturnValue(lines * 20);
  const showMore = () => screen.queryByRole("button", { name: "Show more" });

  beforeEach(() => {
    lineHeight = document.head.appendChild(document.createElement("style"));
    lineHeight.textContent = "* { line-height: 20px }";
  });
  afterEach(() => lineHeight.remove());

  it.each([
    [17, undefined, false],
    [18, undefined, true],
    [7, 6, false],
    [8, 6, true],
  ])(
    "of %i lines, with a limit of %s, is cut short: %s",
    async (lines, collapsedCommentLines, cut) => {
      setLines(lines);
      await openComment({}, { config: { collapsedCommentLines } });
      expect(showMore() !== null).toBe(cut);
    },
  );

  it("opens for good with Show more, which moves focus to the text", async () => {
    setLines(50);
    await openComment({});
    fireEvent.click(showMore()!);
    expect(showMore()).toBeNull();
    expect(screen.getByText("Hello").closest("[tabindex]")).toHaveFocus();
  });

  it("is never cut when the host turns that off", async () => {
    setLines(50);
    await openComment({}, { config: { collapseLongComments: false } });
    expect(showMore()).toBeNull();
  });

  it("is not cut when the reader has just posted it", async () => {
    setLines(50);
    const { form } = await openComment({}, { viewer: { account: alice } });
    form("comment").write("Mine");
    await form("comment").submit();
    await screen.findByText("Mine");

    const [mine, other] = articles();
    expect(within(mine!).queryByRole("button", { name: "Show more" })).toBeNull();
    expect(within(other!).getByRole("button", { name: "Show more" })).toBeVisible();
  });
});
