import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { held } from "./helpers/held";
import { alice, bob, openDiscussion, type ThreadSpec } from "./helpers/openDiscussion";

const fromAlice = { author: alice, ago: "5m", body: "From Alice" } as const;
const fromBob = { author: bob, ago: "10m", body: "From Bob" } as const;
const signedIn = { account: alice };
const moderator = { account: alice, moderator: true };

/** Silences what the library reports to the developer. */
const silenceErrors = () => vi.spyOn(console, "error").mockImplementation(() => {});

const button = (name: string) => screen.getByRole("button", { name });

type Discussion = Awaited<ReturnType<typeof openDiscussion>>;

/** What another reader does to the comment From Alice. It shows here at the next refresh. */
const elsewhere = ({ adapter }: Discussion) => {
  const target = { discussionId: "discussion", commentId: "comment-fromAlice" };
  return {
    edit: (value: string) =>
      adapter.update({ ...target, draft: { body: { source: { value, mimeType: "text/plain" } } } }),
    delete: () => adapter.delete(target),
  };
};

/** Posting a comment refreshes the discussion. */
async function refresh({ form }: Discussion) {
  form("comment").write("Something else");
  await form("comment").submit();
  await screen.findByText("Something else");
}

/** The host page's own key handler. */
function hostKeys() {
  const onKeyDown = vi.fn();
  document.body.addEventListener("keydown", onKeyDown);
  return { onKeyDown, remove: () => document.body.removeEventListener("keydown", onKeyDown) };
}

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("writing an edit", () => {
  it("the form takes the place of the text and starts with its source", async () => {
    const { comment, form } = await openDiscussion({
      comments: {
        fromAlice: { ...fromAlice, body: { source: "From *Alice*", rendered: "From Alice" } },
        fromBob,
      },
      viewer: moderator,
    });
    comment("From Alice").press("Edit");

    expect(form("edit").text()).toBe("From *Alice*");
    expect(screen.queryByText("From Alice")).toBeNull();
    expect(comment("From Bob").actions()).toEqual(["Reply", "Edit", "Delete"]);
  });

  it.each([
    ["unchanged", "From Alice"],
    ["blank", "  \n"],
    ["too long", "x".repeat(21)],
  ])("text that is %s cannot be saved", async (_case, text) => {
    const { comment, form, requests } = await openDiscussion({
      comments: { fromAlice },
      viewer: signedIn,
      config: { maxCommentLength: 20 },
    });
    comment("From Alice").press("Edit");
    form("edit").write("Better");
    expect(form("edit").canSend()).toBe(true);

    form("edit").write(text);
    expect(form("edit").canSend()).toBe(false);
    await form("edit").submit();
    expect(requests).not.toContain("update");
  });

  it("Escape closes an unchanged edit, and Cancel drops a changed one", async () => {
    const host = hostKeys();
    const { comment, form, isOpen } = await openDiscussion({
      comments: { fromAlice },
      viewer: signedIn,
    });
    comment("From Alice").press("Edit");
    form("edit").write("Half edited");
    form("edit").pressEscape();
    expect(form("edit").text()).toBe("Half edited");
    expect(host.onKeyDown).toHaveBeenCalledOnce();

    form("edit").cancel();
    expect(isOpen("edit")).toBe(false);
    expect(button("Edit")).toHaveFocus();

    comment("From Alice").press("Edit");
    expect(form("edit").text()).toBe("From Alice");
    form("edit").pressEscape();
    expect(isOpen("edit")).toBe(false);
    expect(button("Edit")).toHaveFocus();
    expect(host.onKeyDown).toHaveBeenCalledOnce();
    host.remove();
  });

  it("an untouched edit stays unchanged when someone else edits the comment", async () => {
    const discussion = await openDiscussion({ comments: { fromAlice }, viewer: signedIn });
    const { comment, form, isOpen } = discussion;
    comment("From Alice").press("Edit");
    await elsewhere(discussion).edit("Their text");
    await refresh(discussion);
    expect(screen.getByText(/^Edited/)).toBeVisible();

    expect(form("edit").text()).toBe("From Alice");
    expect(form("edit").canSend()).toBe(false);
    form("edit").pressEscape();
    expect(isOpen("edit")).toBe(false);
    expect(screen.getByText("Their text")).toBeVisible();
  });

  it("an edit goes when a refresh finds that the comment was deleted", async () => {
    const discussion = await openDiscussion({ comments: { fromAlice }, viewer: signedIn });
    const { comment, form, isOpen } = discussion;
    comment("From Alice").press("Edit");
    form("edit").write("Half edited");
    await elsewhere(discussion).delete();
    expect(isOpen("edit")).toBe(true);

    await refresh(discussion);
    expect(isOpen("edit")).toBe(false);
  });
});

describe("saving an edit", () => {
  it("sends only the text, with the host's MIME type", async () => {
    const { adapter, comment, form } = await openDiscussion({
      comments: { fromAlice },
      viewer: signedIn,
      config: { inputMimeType: "text/x-host" },
    });
    const update = vi.spyOn(adapter, "update");
    comment("From Alice").press("Edit");
    form("edit").write(" Better \n");
    await form("edit").submit();

    expect(update.mock.calls[0]![0].draft).toEqual({
      body: { source: { value: " Better \n", mimeType: "text/x-host" } },
    });
  });

  it("the form stays shut until the refreshed comments arrive, and sends once", async () => {
    const refreshed = held();
    const { comment, form, isOpen, requests } = await openDiscussion({
      comments: { fromAlice },
      viewer: signedIn,
      onRequest: (operation, sent) =>
        operation === "getRoots" && sent.includes("update") ? refreshed.promise : undefined,
    });
    comment("From Alice").press("Edit");
    form("edit").write("Better");
    await form("edit").submit();
    await waitFor(() => expect(requests.at(-1)).toBe("getRoots"));
    expect(form("edit").isSending()).toBe(true);
    expect(button("Saving")).toBeDisabled();
    expect(button("Cancel")).toBeDisabled();
    await form("edit").submit();

    await refreshed.release();
    await waitFor(() => expect(isOpen("edit")).toBe(false));
    expect(screen.getByText("Better")).toBeVisible();
    expect(screen.getByText(/^Edited/)).toBeVisible();
    expect(button("Edit")).toHaveFocus();
    expect(requests.filter((operation) => operation === "update")).toHaveLength(1);
  });

  it("opened again, the form starts with the saved text and stays open", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const discussion = await openDiscussion({ comments: { fromAlice }, viewer: signedIn });
    const { comment, form, isOpen } = discussion;
    comment("From Alice").press("Edit");
    form("edit").write("Better");
    await form("edit").submit();
    await waitFor(() => expect(isOpen("edit")).toBe(false));

    comment("Better").press("Edit");
    expect(form("edit").text()).toBe("Better");
    form("edit").write("Better still");
    await refresh(discussion);
    // Nothing left over from the finished save may close the form opened after it.
    act(() => vi.advanceTimersByTime(2000));
    expect(form("edit").text()).toBe("Better still");
  });

  it("the comment keeps its place", async () => {
    const { comment, form, isOpen } = await openDiscussion({
      comments: { fromAlice, fromBob },
      viewer: moderator,
    });
    comment("From Bob").press("Edit");
    form("edit").write("Better");
    await form("edit").submit();
    await waitFor(() => expect(isOpen("edit")).toBe(false));

    const [first, second] = screen.getAllByRole("article");
    expect(first).toHaveTextContent("From Alice");
    expect(second).toHaveTextContent("Better");
  });

  it("a long comment that the reader opened stays open", async () => {
    // jsdom does no layout, so every comment is given a height of 50 lines.
    vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockReturnValue(1000);
    const lines = document.head.appendChild(document.createElement("style"));
    lines.textContent = "* { line-height: 20px }";

    const { comment, form, isOpen } = await openDiscussion({
      comments: { fromAlice },
      viewer: signedIn,
    });
    fireEvent.click(button("Show more"));
    comment("From Alice").press("Edit");
    form("edit").write("Better");
    await form("edit").submit();
    await waitFor(() => expect(isOpen("edit")).toBe(false));

    expect(screen.getByText("Better")).toBeVisible();
    expect(screen.queryByRole("button", { name: "Show more" })).toBeNull();
    lines.remove();
  });

  it("a failure keeps the text, says to check first and is not retried", async () => {
    silenceErrors();
    const { comment, form, requests } = await openDiscussion({
      comments: { fromAlice },
      viewer: signedIn,
      onRequest: (operation) => {
        if (operation === "update") throw new Error("private detail");
      },
    });
    comment("From Alice").press("Edit");
    form("edit").write("Better");
    await form("edit").submit();

    await waitFor(() =>
      expect(form("edit").error()).toBe(
        "Something went wrong while saving your changes. Check the comment before trying again.",
      ),
    );
    expect(form("edit").isSending()).toBe(false);
    expect(form("edit").text()).toBe("Better");
    expect(requests.filter((operation) => operation === "update")).toHaveLength(1);

    form("edit").write("Better still");
    expect(form("edit").error()).toBeNull();
  });

  it("a comment that was deleted elsewhere is said to be gone, and the text stays", async () => {
    silenceErrors();
    const discussion = await openDiscussion({ comments: { fromAlice }, viewer: signedIn });
    const { comment, form } = discussion;
    comment("From Alice").press("Edit");
    form("edit").write("Better");
    await elsewhere(discussion).delete();
    await form("edit").submit();

    await waitFor(() =>
      expect(form("edit").error()).toBe("The requested comment or discussion couldn’t be found."),
    );
    expect(form("edit").text()).toBe("Better");
  });
});

describe("deleting", () => {
  it.each(["Cancel", "Escape"])("asks first, and %s leaves the comment alone", async (way) => {
    const host = hostKeys();
    const { comment, form, isOpen, requests } = await openDiscussion({
      comments: { fromAlice },
      viewer: signedIn,
    });
    comment("From Alice").press("Delete");
    expect(screen.getByText("Delete this comment?")).toBeVisible();
    expect(button("Cancel")).toHaveFocus();
    expect(button("Cancel")).toHaveAccessibleDescription("Delete this comment?");

    if (way === "Cancel") form("delete").cancel();
    else form("delete").pressEscape();

    expect(isOpen("delete")).toBe(false);
    expect(button("Delete")).toHaveFocus();
    expect(screen.getByText("From Alice")).toBeVisible();
    expect(requests).not.toContain("delete");
    expect(host.onKeyDown).not.toHaveBeenCalled();
    host.remove();
  });

  it("the form stays shut until the refreshed comments arrive, and sends once", async () => {
    const refreshed = held();
    const { comment, form, isOpen, requests } = await openDiscussion({
      comments: { fromAlice, fromBob },
      viewer: signedIn,
      onRequest: (operation, sent) =>
        operation === "getRoots" && sent.includes("delete") ? refreshed.promise : undefined,
    });
    comment("From Alice").press("Delete");
    await form("delete").submit();
    await waitFor(() => expect(requests.at(-1)).toBe("getRoots"));
    expect(form("delete").isSending()).toBe(true);
    expect(button("Deleting")).toBeDisabled();
    expect(button("Cancel")).toBeDisabled();
    form("delete").pressEscape();
    await form("delete").submit();
    expect(isOpen("delete")).toBe(true);

    await refreshed.release();
    await waitFor(() => expect(screen.queryByText("From Alice")).toBeNull());
    expect(screen.getByText("From Bob")).toBeVisible();
    expect(requests.filter((operation) => operation === "delete")).toHaveLength(1);
  });

  it("a failure keeps the comment, says to check first and is not retried", async () => {
    silenceErrors();
    const { comment, form, requests } = await openDiscussion({
      comments: { fromAlice },
      viewer: signedIn,
      onRequest: (operation) => {
        if (operation === "delete") throw new Error("private detail");
      },
    });
    const message =
      "Something went wrong while deleting the comment. Check the discussion before trying again.";
    comment("From Alice").press("Delete");
    await form("delete").submit();

    await waitFor(() => expect(form("delete").error()).toBe(message));
    expect(button("Cancel")).toHaveAccessibleDescription(`Delete this comment? ${message}`);
    expect(button("Cancel")).toHaveFocus();
    expect(screen.getByText("From Alice")).toBeVisible();
    expect(requests.filter((operation) => operation === "delete")).toHaveLength(1);

    form("delete").cancel();
    comment("From Alice").press("Delete");
    expect(form("delete").error()).toBeNull();
  });

  it("the failure's message goes while the reader tries again", async () => {
    silenceErrors();
    const second = held();
    const { comment, form } = await openDiscussion({
      comments: { fromAlice },
      viewer: signedIn,
      onRequest: (operation, sent) => {
        if (operation !== "delete") return;
        if (sent.filter((each) => each === "delete").length > 1) return second.promise;
        throw new Error("down");
      },
    });
    comment("From Alice").press("Delete");
    await form("delete").submit();
    await waitFor(() => expect(form("delete").error()).not.toBeNull());

    await form("delete").submit();
    expect(form("delete").isSending()).toBe(true);
    expect(form("delete").error()).toBeNull();
    await second.release();
    await waitFor(() => expect(screen.queryByText("From Alice")).toBeNull());
  });

  it("the backend decides what is left: nothing, or a place for the replies", async () => {
    const root: ThreadSpec = {
      ...fromAlice,
      ago: "1h",
      replies: [fromBob, { ...fromBob, body: "Also from Bob" }],
    };
    const { comment, form } = await openDiscussion({ comments: { root }, viewer: moderator });

    comment("Also from Bob").press("Delete");
    await form("delete").submit();
    await waitFor(() => expect(screen.queryByText("Also from Bob")).toBeNull());
    expect(button("Hide 1 reply")).toBeVisible();
    expect(screen.queryByText("Deleted comment")).toBeNull();

    comment("From Alice").press("Delete");
    await form("delete").submit();
    expect(await screen.findByText("Deleted comment")).toBeVisible();
    expect(screen.queryByText("From Alice")).toBeNull();
    expect(comment("From Bob").actions()).toEqual(["Reply", "Edit", "Delete"]);
  });

  it("emptying the last page takes the reader to the new last page", async () => {
    const { comment, form } = await openDiscussion({
      comments: { fromAlice, fromBob, last: { ...fromBob, ago: "1h", body: "On the last page" } },
      viewer: moderator,
      config: { commentsPerPage: 1 },
    });
    fireEvent.click(button("3"));
    await screen.findByText("On the last page");
    comment("On the last page").press("Delete");
    await form("delete").submit();

    expect(await screen.findByText("From Bob")).toBeVisible();
    expect(button("2")).toHaveAttribute("aria-current", "page");
  });
});

describe("both", () => {
  it.each([
    ["edit", "Edit", "update"],
    ["delete", "Delete", "delete"],
  ] as const)("a saved %s counts as done when the refresh fails", async (kind, action, request) => {
    silenceErrors();
    let down = true;
    const { comment, form, isOpen } = await openDiscussion({
      comments: { fromAlice },
      viewer: signedIn,
      onRequest: (operation, sent) => {
        if (down && operation === "getRoots" && sent.includes(request)) throw new Error("down");
      },
    });
    comment("From Alice").press(action);
    if (kind === "edit") form("edit").write("Better");
    await form(kind).submit();

    await waitFor(() => expect(isOpen(kind)).toBe(false));
    expect(screen.getByText("We couldn’t load comments. Please try again.")).toBeVisible();
    expect(screen.getByText("From Alice")).toBeVisible();

    down = false;
    fireEvent.click(button("Try again"));
    await waitFor(() => expect(screen.queryByText("From Alice")).toBeNull());
    expect(screen.queryAllByText("Better")).toHaveLength(kind === "edit" ? 1 : 0);
  });

  it.each([
    ["Reply", "reply"],
    ["Edit", "edit"],
    ["Delete", "delete"],
  ] as const)(
    "an open %s form hides the comment's actions until it closes",
    async (action, kind) => {
      const { comment, form } = await openDiscussion({ comments: { fromAlice }, viewer: signedIn });
      const card = comment("From Alice");
      card.press(action);

      const article = screen.getByRole("article");
      const outside = [...article.querySelectorAll("button")].filter(
        (each) => !each.closest("form"),
      );
      expect(outside).toEqual([]);

      form(kind).cancel();
      expect(card.actions()).toEqual(["Reply", "Edit", "Delete"]);
    },
  );
});
