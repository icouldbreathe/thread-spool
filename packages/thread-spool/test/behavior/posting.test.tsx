import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { held } from "./helpers/held";
import { alice, bob, openDiscussion } from "./helpers/openDiscussion";

const fromAlice = { author: alice, ago: "5m", body: "From Alice" } as const;
const fromBob = { author: bob, ago: "10m", body: "From Bob" } as const;
const signedIn = { account: alice };
const guestsAllowed = { allowAnonymous: true };

/** Silences and records what the library reports to the developer. */
const report = (method: "error" | "warn") => vi.spyOn(console, method).mockImplementation(() => {});

afterEach(() => vi.restoreAllMocks());

describe("writing", () => {
  it.each(["comment", "reply"] as const)(
    "a %s can be sent only with some text, within the length limit",
    async (kind) => {
      const { comment, form } = await openDiscussion({
        comments: { fromBob },
        viewer: signedIn,
        config: { maxCommentLength: 5 },
      });
      if (kind === "reply") comment("From Bob").press("Reply");

      const canSend = (text: string) => {
        form(kind).write(text);
        return form(kind).canSend();
      };

      expect(canSend("   ")).toBe(false);
      expect(canSend("12345")).toBe(true);
      expect(canSend("123456")).toBe(false);
    },
  );

  it.each([
    ["", "Name cannot be empty"],
    ["<b>Sam</b>", "Name contains invalid characters"],
    ["Samantha the Third", "Name cannot exceed 12 characters"],
  ])("a guest named %j is told what is wrong, and nothing is sent", async (name, error) => {
    const { form, requests } = await openDiscussion({
      comments: { fromBob },
      config: { ...guestsAllowed, maxDisplayNameLength: 12 },
    });
    form("comment").write("Hello");
    form("comment").writeGuestName(name);
    await form("comment").submit();

    expect(form("comment").error()).toBe(error);
    expect(requests).not.toContain("create");
  });

  it.each(["text", "name"])("an error clears once the reader changes the %s", async (field) => {
    const { form } = await openDiscussion({ comments: { fromBob }, config: guestsAllowed });
    form("comment").write("Hello");
    await form("comment").submit();
    expect(form("comment").error()).toBe("Name cannot be empty");

    if (field === "text") form("comment").write("Hello there");
    else form("comment").writeGuestName("Sam");
    expect(form("comment").error()).toBeNull();
  });

  it("the name a guest posts under fills their other forms", async () => {
    const { comment, form, isOpen } = await openDiscussion({
      comments: { fromBob },
      config: guestsAllowed,
    });
    comment("From Bob").press("Reply");
    form("reply").write("Hello");
    form("reply").writeGuestName("Sam");
    expect(form("comment").guestName()).toBe("");

    await form("reply").submit();
    await waitFor(() => expect(isOpen("reply")).toBe(false));
    expect(form("comment").guestName()).toBe("Sam");

    comment("From Bob").press("Reply");
    expect(form("reply").guestName()).toBe("Sam");
  });

  it("posting a reply leaves what is written in the comment form, name included", async () => {
    const { comment, form, isOpen } = await openDiscussion({
      comments: { fromBob },
      config: guestsAllowed,
    });
    form("comment").write("Unfinished");
    form("comment").writeGuestName("Samantha");
    comment("From Bob").press("Reply");
    form("reply").write("Hello");
    form("reply").writeGuestName("Sam");

    await form("reply").submit();
    await waitFor(() => expect(isOpen("reply")).toBe(false));
    expect(form("comment").text()).toBe("Unfinished");
    expect(form("comment").guestName()).toBe("Samantha");
  });

  it("each open form keeps its own text when another opens or closes", async () => {
    const { comment, form, isOpen } = await openDiscussion({
      comments: { fromAlice, fromBob },
      viewer: signedIn,
    });
    form("comment").write("A comment");
    comment("From Bob").press("Reply");
    form("reply").write("A reply");
    comment("From Alice").press("Edit");
    form("edit").write("An edit");
    expect(form("comment").text()).toBe("A comment");
    expect(form("reply").text()).toBe("A reply");

    form("reply").cancel();
    expect(isOpen("reply")).toBe(false);
    expect(form("comment").text()).toBe("A comment");
    expect(form("edit").text()).toBe("An edit");
  });

  it("replies to different comments keep separate text", async () => {
    const { comment } = await openDiscussion({
      comments: { fromAlice, fromBob },
      viewer: signedIn,
    });
    const replyTo = (text: string) => {
      const card = within(screen.getByText(text).closest<HTMLElement>('[role="article"]')!);
      const field = () => card.getByRole<HTMLTextAreaElement>("textbox", { name: "Reply" });
      return {
        text: () => field().value,
        write: (value: string) => fireEvent.change(field(), { target: { value } }),
        cancel: () => fireEvent.click(card.getByRole("button", { name: "Cancel" })),
      };
    };
    comment("From Alice").press("Reply");
    replyTo("From Alice").write("To Alice");
    comment("From Bob").press("Reply");
    expect(replyTo("From Bob").text()).toBe("");
    replyTo("From Bob").write("To Bob");
    expect(replyTo("From Alice").text()).toBe("To Alice");

    replyTo("From Bob").cancel();
    expect(replyTo("From Alice").text()).toBe("To Alice");
  });

  it("Escape closes a reply only while it is empty, and Cancel always does", async () => {
    const { comment, form, isOpen } = await openDiscussion({
      comments: { fromBob },
      viewer: signedIn,
    });
    comment("From Bob").press("Reply");
    form("reply").write("Half written");
    form("reply").pressEscape();
    expect(form("reply").text()).toBe("Half written");

    form("reply").cancel();
    expect(isOpen("reply")).toBe(false);

    comment("From Bob").press("Reply");
    expect(form("reply").text()).toBe("");
    form("reply").pressEscape();
    expect(isOpen("reply")).toBe(false);
  });
});

describe("sending", () => {
  it("a guest's comment goes as typed, with the name and the host's MIME type", async () => {
    const { adapter, form } = await openDiscussion({
      comments: { fromBob },
      config: { ...guestsAllowed, inputMimeType: "text/plain" },
    });
    const create = vi.spyOn(adapter, "create");
    form("comment").write("  Hello \n");
    form("comment").writeGuestName(" Sam ");
    await form("comment").submit();

    expect(create.mock.calls[0]![0].draft).toEqual({
      parentId: null,
      guestName: " Sam ",
      body: { source: { value: "  Hello \n", mimeType: "text/plain" } },
    });
  });

  it("a signed-in reply names the comment it answers, and no author", async () => {
    const { adapter, comment, form } = await openDiscussion({
      comments: { fromBob },
      viewer: signedIn,
    });
    const create = vi.spyOn(adapter, "create");
    comment("From Bob").press("Reply");
    expect(form("reply").guestName()).toBeNull();
    form("reply").write("Hello");
    await form("reply").submit();

    expect(create.mock.calls[0]![0].draft).toEqual({
      parentId: expect.stringContaining("fromBob"),
      body: { source: { value: "Hello", mimeType: "text/markdown" } },
    });
  });

  it("the form stays shut until the refreshed comments arrive, and sends once", async () => {
    const refresh = held();
    const { form, requests } = await openDiscussion({
      comments: { fromBob },
      viewer: signedIn,
      onRequest: (operation, sent) =>
        operation === "getRoots" && sent.includes("create") ? refresh.promise : undefined,
    });
    form("comment").write("Hello");
    await form("comment").submit();
    await waitFor(() => expect(requests.at(-1)).toBe("getRoots"));
    await form("comment").submit();
    expect(form("comment").isSending()).toBe(true);
    expect(form("comment").text()).toBe("Hello");

    await refresh.release();
    await waitFor(() => expect(form("comment").isSending()).toBe(false));
    expect(form("comment").text()).toBe("");
    expect(requests.filter((operation) => operation === "create")).toHaveLength(1);
  });

  it("a failure keeps the text, says to check first and is not retried", async () => {
    report("error");
    const { form, requests } = await openDiscussion({
      comments: { fromBob },
      viewer: signedIn,
      onRequest: (operation) => {
        if (operation === "create") throw new Error("private detail");
      },
    });
    form("comment").write("Hello");
    await form("comment").submit();

    await waitFor(() =>
      expect(form("comment").error()).toBe(
        "Something went wrong while posting. Check the discussion before trying again.",
      ),
    );
    expect(form("comment").isSending()).toBe(false);
    expect(form("comment").text()).toBe("Hello");
    expect(requests.filter((operation) => operation === "create")).toHaveLength(1);
  });

  it("a saved reply counts as posted when the refresh fails", async () => {
    report("error");
    const { comment, form, isOpen } = await openDiscussion({
      comments: { fromBob },
      viewer: signedIn,
      onRequest: (operation, sent) => {
        if (operation === "getRoots" && sent.includes("create")) throw new Error("down");
      },
    });
    comment("From Bob").press("Reply");
    form("reply").write("Hello");
    await form("reply").submit();

    await waitFor(() => expect(isOpen("reply")).toBe(false));
    expect(screen.getByText("Hello")).toBeVisible();
    expect(screen.getByText("We couldn’t load comments. Please try again.")).toBeVisible();
  });
});

describe("after posting", () => {
  const config = { commentsPerPage: 1 };
  const sort = () => screen.getByRole<HTMLSelectElement>("combobox", { name: "Sort comments" });
  const page = () =>
    screen.getAllByRole("button").find((button) => button.ariaCurrent === "page")?.textContent;

  /** Moves a reader to the second page of the oldest comments, where the newest one is. */
  async function goToOldestPageTwo() {
    fireEvent.change(sort(), { target: { value: "oldest" } });
    await screen.findByText("From Bob");
    fireEvent.click(screen.getByRole("button", { name: "2" }));
    await screen.findByText("From Alice");
  }

  it("a new comment takes the reader to newest, page one, and is announced there", async () => {
    const newest = held();
    let readsAfterPosting = 0;
    const { announcement, form } = await openDiscussion({
      comments: { fromAlice, fromBob },
      viewer: signedIn,
      config,
      // The first read refreshes the page the reader is on. The second is the page they go to.
      onRequest: (operation, sent) => {
        if (operation !== "getRoots" || !sent.includes("create")) return;
        readsAfterPosting += 1;
        if (readsAfterPosting === 2) return newest.promise;
      },
    });
    await goToOldestPageTwo();
    form("comment").write("Brand new");
    await form("comment").submit();

    await waitFor(() => expect(readsAfterPosting).toBe(2));
    expect(screen.queryByText("Brand new")).toBeNull();
    expect(announcement()).not.toContain("Comment posted");

    await newest.release();
    expect(await screen.findByText("Brand new")).toBeVisible();
    expect(announcement()).toBe("Comment posted");
    expect([sort().value, page()]).toEqual(["newest", "1"]);
  });

  it("a reply leaves the reader where they were, with focus back on Reply", async () => {
    const { announcement, comment, form, isOpen } = await openDiscussion({
      comments: { fromAlice, fromBob },
      viewer: signedIn,
      config,
    });
    await goToOldestPageTwo();
    comment("From Alice").press("Reply");
    form("reply").write("Hello");
    await form("reply").submit();

    await waitFor(() => expect(isOpen("reply")).toBe(false));
    expect(screen.getByText("Hello")).toBeVisible();
    expect(announcement()).toBe("Reply posted");
    expect([sort().value, page()]).toEqual(["oldest", "2"]);
    expect(document.activeElement).toHaveAccessibleName("Reply");
    expect(screen.getByText("From Alice").closest('[role="article"]')).toContainElement(
      document.activeElement as HTMLElement,
    );
  });

  it("a reply to a comment whose replies are hidden opens them", async () => {
    const { comment, form, isOpen } = await openDiscussion({
      comments: { fromAlice: { ...fromAlice, replies: [fromBob] } },
      viewer: signedIn,
    });
    fireEvent.click(screen.getByRole("button", { name: "Hide 1 reply" }));
    expect(screen.getByText("From Bob")).not.toBeVisible();

    comment("From Alice").press("Reply");
    form("reply").write("Hello");
    await form("reply").submit();

    await waitFor(() => expect(isOpen("reply")).toBe(false));
    expect(screen.getByText("Hello")).toBeVisible();
    expect(screen.getByText("From Bob")).toBeVisible();

    // The reader can still hide them again.
    fireEvent.click(screen.getByRole("button", { name: "Hide 2 replies" }));
    expect(screen.getByText("Hello")).not.toBeVisible();
  });

  it.each([
    ["answers another comment", () => ({ id: "stray", parentId: "elsewhere" })],
    ["is the one replied to", (parentId: string) => ({ id: parentId, parentId })],
  ])("a returned comment that %s is ignored, with a warning", async (_case, identity) => {
    const warn = report("warn");
    const { adapter, comment, form, isOpen } = await openDiscussion({
      comments: { fromBob },
      viewer: signedIn,
    });
    const create = adapter.create;
    vi.spyOn(adapter, "create").mockImplementation(async (params) => {
      const { comment: saved } = await create(params);
      return {
        comment: {
          ...saved,
          ...identity(params.draft.parentId!),
          body: { source: { value: "Stray", mimeType: "text/plain" } },
        },
      };
    });
    comment("From Bob").press("Reply");
    form("reply").write("Hello");
    await form("reply").submit();

    await waitFor(() => expect(isOpen("reply")).toBe(false));
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("does not answer the comment"));
    expect(screen.queryByText("Stray")).toBeNull();
    // The refresh brings in the reply as it was saved.
    expect(await screen.findByText("Hello")).toBeVisible();
  });
});
