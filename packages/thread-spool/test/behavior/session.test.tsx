import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { alice, bob, openDiscussion } from "./helpers/openDiscussion";

const signedIn = { account: alice };
const hello = { author: alice, ago: "5m", body: "Hello" } as const;
const there = { author: bob, ago: "5m", body: "Another discussion" } as const;
const guests = { allowAnonymous: true };

/** Says who is commenting, or null. */
const sessionLine = () =>
  screen.queryByText(/^(Commenting|Signed in) as/)?.parentElement?.textContent ?? null;
const count = (requests: readonly string[], operation: string) =>
  requests.filter((each) => each === operation).length;

/** Holds the requests made after `start`, until `release` or `fail`. */
function holdable(operation: string) {
  let holding = false;
  let settle: { resolve: () => void; reject: (error: Error) => void } | undefined;
  return {
    onRequest: (each: string) =>
      holding && each === operation
        ? new Promise<void>((resolve, reject) => (settle = { resolve, reject }))
        : undefined,
    start: () => (holding = true),
    release: () => act(async () => settle!.resolve()),
    fail: () => act(async () => settle!.reject(new Error("private detail"))),
  };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("signing in and out", () => {
  const onSignIn = () => {};

  it.each([
    ["a signed-in reader", { viewer: signedIn }, "Commenting as Alice"],
    ["one in a locked discussion", { viewer: signedIn, locked: true }, "Signed in as Alice"],
    [
      "one who may not comment",
      { viewer: signedIn, permissions: { canComment: false } },
      "Signed in as Alice",
    ],
    ["a guest who may sign in", { config: guests, onSignIn }, "Commenting as a guest"],
    ["a guest in a locked discussion", { config: guests, onSignIn, locked: true }, null],
    ["a guest where guests may not comment", { onSignIn }, null],
    ["a guest with no way to sign in", { config: guests }, null],
  ])("says who is commenting: %s", async (_who, circumstances, line) => {
    await openDiscussion({ comments: { hello }, ...circumstances });
    expect(sessionLine()).toBe(line);
  });

  it("the comment form shows the reader's picture, then the host's, then their initial", async () => {
    const own = "https://example.com/own.png";
    const member = "https://example.com/member.png";
    const { change } = await openDiscussion({
      comments: { hello },
      viewer: signedIn,
      picture: own,
      onSignIn,
      config: {
        ...guests,
        defaultAuthenticatedAvatarUrl: member,
        defaultGuestAvatarUrl: "https://example.com/guest.png",
      },
    });
    const line = () => screen.getByText(/^(Commenting|Signed in) as/).parentElement!.parentElement!;
    const picture = () => line().querySelector("img, [data-shade]");

    expect(picture()).toHaveAttribute("src", own);
    fireEvent.error(picture()!);
    expect(picture()).toHaveAttribute("src", member);
    fireEvent.error(picture()!);
    expect(picture()).toHaveTextContent(/^A$/);

    // The same shade as on the reader's own comments, whose picture fails in the same way.
    const onComment = () =>
      screen.getByText("Hello").closest('[role="article"]')!.querySelector(".thread-spool-avatar")!
        .firstElementChild!;
    fireEvent.error(onComment());
    expect(onComment().getAttribute("data-shade")).toMatch(/^\d$/);
    expect(picture()!.getAttribute("data-shade")).toBe(onComment().getAttribute("data-shade"));

    await change({ viewer: null });
    expect(sessionLine()).toBe("Commenting as a guest");
    const whole = line().parentElement!;
    expect(whole).toContainElement(screen.getByRole("button", { name: "Sign in" }));
    expect(whole.querySelector("img, svg, [data-shade]")).toBeNull();
  });

  it("calls the host from buttons that show only when the host can act", async () => {
    const calls = { onSignIn: vi.fn(), onSignOut: vi.fn() };
    const button = (name: string) => screen.queryByRole("button", { name });
    const { change } = await openDiscussion({ comments: { hello }, ...calls });
    expect(button("Sign out")).toBeNull();
    fireEvent.click(button("Sign in")!);
    expect(calls.onSignIn).toHaveBeenCalledOnce();

    await change({ viewer: signedIn });
    expect(button("Sign in")).toBeNull();
    fireEvent.click(button("Sign out")!);
    expect(calls.onSignOut).toHaveBeenCalledOnce();

    await change({ onSignIn: undefined, onSignOut: undefined });
    expect(button("Sign out")).toBeNull();
    await change({ viewer: null });
    expect(button("Sign in")).toBeNull();
  });

  it("can start from the host's own prompt", async () => {
    const start = vi.fn();
    await openDiscussion({
      comments: { hello },
      onSignIn: start,
      components: {
        SignInPrompt: ({ onSignIn }) => <button onClick={() => onSignIn()}>Join us</button>,
      },
    });
    expect(screen.queryByRole("button", { name: "Sign in" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Join us" }));
    expect(start).toHaveBeenCalledOnce();
  });

  it("keeps what is written, and does not load the comments again", async () => {
    const { change, comment, form, requests } = await openDiscussion({
      comments: { hello },
      config: guests,
    });
    form("comment").write("Half a comment");
    form("comment").writeGuestName("Visitor");
    comment("Hello").press("Reply");
    form("reply").write("Half a reply");

    await change({ viewer: signedIn });
    expect(form("comment").text()).toBe("Half a comment");
    expect(form("comment").guestName()).toBeNull();
    expect(form("reply").text()).toBe("Half a reply");

    await change({ viewer: null });
    expect(form("comment").text()).toBe("Half a comment");
    expect(form("comment").guestName()).toBe("Visitor");
    expect(form("reply").text()).toBe("Half a reply");
    expect(count(requests, "getRoots")).toBe(1);
  });

  it("drops the old permissions at once, before the new ones arrive", async () => {
    const viewer = holdable("getViewer");
    const { change, comment } = await openDiscussion({
      comments: { hello },
      viewer: signedIn,
      onRequest: viewer.onRequest,
    });
    expect(comment("Hello").actions()).toContain("Edit");

    viewer.start();
    const changed = change({ viewer: { account: bob, moderator: true } });
    expect(comment("Hello").actions()).toEqual(["Reply"]);
    await waitFor(() => expect(sessionLine()).toBe("Commenting as Bob"));

    await viewer.release();
    await changed;
    expect(comment("Hello").actions()).toContain("Delete");
  });

  it.each(["Edit", "Delete"] as const)(
    "renewing a session leaves an open %s form usable",
    async (action) => {
      const kind = action === "Edit" ? "edit" : "delete";
      const viewer = holdable("getViewer");
      const { change, comment, form, requests } = await openDiscussion({
        comments: { hello },
        viewer: signedIn,
        onRequest: viewer.onRequest,
      });
      comment("Hello").press(action);
      if (kind === "edit") form("edit").write("Half an edit");

      viewer.start();
      const renewed = change({ viewer: signedIn });
      await waitFor(() => expect(count(requests, "getViewer")).toBe(2));
      expect(form(kind).shutReason()).toBeNull();
      expect(form(kind).canSend()).toBe(true);

      await viewer.release();
      await renewed;
      expect(form(kind).shutReason()).toBeNull();
      if (kind === "edit") expect(form("edit").text()).toBe("Half an edit");
    },
  );

  it("signing out shuts an open form before the new permissions arrive", async () => {
    const viewer = holdable("getViewer");
    const { change, comment, form } = await openDiscussion({
      comments: { hello },
      viewer: signedIn,
      onRequest: viewer.onRequest,
    });
    comment("Hello").press("Edit");

    viewer.start();
    const changed = change({ viewer: null });
    expect(form("edit").shutReason()).toBe("You’re signed out. Sign in to continue, or cancel.");
    await viewer.release();
    await changed;
  });
});

describe("another discussion", () => {
  it("starts clean, and so does the first one on return", async () => {
    const replies = [{ author: bob, ago: "4m", body: "A reply" }] as const;
    const { change, comment, form, isOpen } = await openDiscussion({
      comments: {
        hello: { ...hello, replies: [...replies] },
        more: { ...hello, ago: "6m", body: "More" },
      },
      elsewhere: {
        there: { ...there, replies: [...replies] },
        more: { ...there, ago: "6m", body: "More" },
      },
      viewer: signedIn,
      config: { commentsPerPage: 1 },
    });
    const sort = () => screen.getByRole<HTMLSelectElement>("combobox");
    const page = () => document.querySelector('[aria-current="page"]')!.textContent;

    fireEvent.change(sort(), { target: { value: "oldest" } });
    fireEvent.click(await screen.findByRole("button", { name: "2" }));
    await screen.findByText("Hello");
    await waitFor(() => expect(page()).toBe("2"));
    fireEvent.click(screen.getByRole("button", { name: "Hide 1 reply" }));
    form("comment").write("Half a comment");
    comment("Hello").press("Edit");

    for (const [discussionId, text] of [
      ["elsewhere", "Another discussion"],
      ["discussion", "Hello"],
    ] as const) {
      await change({ discussionId });
      await screen.findByText(text);
      expect(form("comment").text()).toBe("");
      expect(isOpen("edit")).toBe(false);
      expect(sort().value).toBe("newest");
      expect(page()).toBe("1");
      expect(screen.getByRole("button", { name: "Hide 1 reply" })).toBeVisible();
    }
  });

  describe.each([
    ["comment", "create"],
    ["reply", "create"],
    ["edit", "update"],
    ["delete", "delete"],
  ] as const)("while a %s is still sending", (kind, operation) => {
    async function leave() {
      const write = holdable(operation);
      const opened = await openDiscussion({
        comments: { hello, second: { ...hello, body: "Second" } },
        elsewhere: { there },
        viewer: signedIn,
        onRequest: write.onRequest,
      });
      const { change, comment, form, requests } = opened;
      write.start();
      if (kind !== "comment")
        comment("Hello").press(({ reply: "Reply", edit: "Edit", delete: "Delete" } as const)[kind]);
      if (kind !== "delete") form(kind).write("Sent on leaving");
      await form(kind).submit();
      await waitFor(() => expect(requests).toContain(operation));

      await change({ discussionId: "elsewhere" });
      await screen.findByText("Another discussion");
      form("comment").write("Written here");
      return { ...opened, write };
    }

    const untouched = ({ form, announcement }: Awaited<ReturnType<typeof leave>>) => {
      expect(form("comment").text()).toBe("Written here");
      expect(announcement()).toBe("");
      expect(screen.queryByRole("alert")).toBeNull();
      expect(screen.queryByText("Sent on leaving")).toBeNull();
    };

    it("finishes there and changes nothing here", async () => {
      const opened = await leave();
      await opened.write.release();
      untouched(opened);

      await opened.change({ discussionId: "discussion" });
      if (kind === "delete") await waitFor(() => expect(screen.queryByText("Hello")).toBeNull());
      else expect(await screen.findByText("Sent on leaving")).toBeVisible();
      expect(screen.getByText("Second")).toBeVisible();
    });

    it("fails without telling the reader", async () => {
      const report = vi.spyOn(console, "error").mockImplementation(() => {});
      const opened = await leave();
      await opened.write.fail();
      untouched(opened);
      expect(report).toHaveBeenCalledOnce();

      await opened.change({ discussionId: "discussion" });
      await screen.findByText("Hello");
      expect(opened.form("comment").text()).toBe("");
      expect(screen.queryByRole("alert")).toBeNull();
    });
  });
});

describe("while the browser is offline", () => {
  afterEach(() => {
    window.dispatchEvent(new Event("online"));
  });

  it("a post waits, and goes once the connection returns", async () => {
    const { form, requests } = await openDiscussion({ comments: { hello }, viewer: signedIn });
    window.dispatchEvent(new Event("offline"));
    form("comment").write("Written offline");
    await form("comment").submit();
    expect(form("comment").isSending()).toBe(true);
    expect(screen.getByRole("button", { name: "Posting" })).toBeVisible();
    expect(requests).not.toContain("create");

    await act(async () => {
      window.dispatchEvent(new Event("online"));
    });
    await waitFor(() => expect(form("comment").text()).toBe(""));
    expect(screen.getByText("Written offline")).toBeVisible();
    expect(count(requests, "create")).toBe(1);
  });

  it.each([
    ["stale", 0, 1],
    ["fresh", 60_000, 0],
  ])("what was read is read again on return only if stale: %s", async (_age, time, reads) => {
    const { requests } = await openDiscussion({
      comments: { hello },
      config: { commentsStaleTimeMs: time, viewerCacheTimeMs: time },
    });
    const before = requests.length;
    await act(async () => {
      window.dispatchEvent(new Event("offline"));
      window.dispatchEvent(new Event("online"));
      await new Promise((done) => setTimeout(done, 20));
    });
    const after = requests.slice(before);
    expect(count(after, "getRoots")).toBe(reads);
    expect(count(after, "getViewer")).toBe(reads);
  });
});

describe("the discussion", () => {
  it("offers to try again when it cannot be drawn, without the private details", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    let broken = false;
    // Within the discussion but outside any comment, whose failures stay in their own row.
    const prompt = () => ({
      SignInPrompt: () => {
        if (broken) throw new Error("private detail");
        return <p>Host prompt</p>;
      },
    });
    const { change, requests } = await openDiscussion({
      comments: { hello },
      onSignIn: () => {},
      components: prompt(),
    });

    broken = true;
    await change({ components: prompt() });
    expect(screen.getByRole("alert")).toHaveTextContent(
      "We couldn’t display the discussion. Please try again.",
    );
    expect(document.body).not.toHaveTextContent("private detail");

    broken = false;
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByText("Host prompt")).toBeVisible();
    expect(await screen.findByText("Hello")).toBeVisible();
    await waitFor(() => expect(count(requests, "getRoots")).toBe(2));
    expect(count(requests, "getViewer")).toBe(2);
  });

  it("is never mounted afresh by a change of session, settings or styling", async () => {
    const { change, form, requests } = await openDiscussion({ comments: { hello } });
    const section = screen.getByRole("region", { name: "Comments" });
    const box = screen.getByRole("textbox", { name: "Comment text" });

    await change({ viewer: signedIn });
    form("comment").write("Half a comment");
    await change({ config: { maxCommentLength: 100 } });
    await change({ classNames: { root: "host-class" }, locked: true });
    await change({ locked: false });

    expect(section).toHaveClass("host-class");
    expect(screen.getByRole("region", { name: "Comments" })).toBe(section);
    expect(screen.getByRole("textbox", { name: "Comment text" })).toBe(box);
    expect(form("comment").text()).toBe("Half a comment");
    expect(count(requests, "getRoots")).toBe(1);
  });
});
