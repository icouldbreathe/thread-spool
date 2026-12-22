import { act, createEvent, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { alice, bob, openDiscussion, type ThreadSpec } from "./helpers/openDiscussion";

const fromAlice = { author: alice, ago: "5m", body: "From Alice" } as const;
const fromBob = { author: bob, ago: "10m", body: "From Bob" } as const;
const signedIn = { account: alice };
const guestsAllowed = { allowAnonymous: true };

const textFields = { comment: "Comment text", reply: "Reply", edit: "Edit your comment" };
const textField = (kind: keyof typeof textFields) =>
  screen.getByRole<HTMLTextAreaElement>("textbox", { name: textFields[kind] });

/** The name field of the form that holds this text field. */
const nameField = (kind: keyof typeof textFields) =>
  within(textField(kind).form!).getByRole("textbox", { name: "Name" });

/** The names of the buttons in the form, in order. */
const buttons = (kind: keyof typeof textFields) =>
  within(textField(kind).form!)
    .getAllByRole("button")
    .map((button) => button.textContent);

const count = (requests: readonly string[], operation: string) =>
  requests.filter((each) => each === operation).length;

/** A request that waits until the test lets it go, or fails it. */
function held() {
  let resolve!: () => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<void>((done, fail) => {
    resolve = done;
    reject = fail;
  });
  return {
    promise,
    release: () => act(async () => resolve()),
    fail: () => act(async () => reject(new Error("private detail"))),
  };
}

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => vi.restoreAllMocks());

describe("writing", () => {
  it("a count appears near the limit, and text over it is kept and marked", async () => {
    const { form } = await openDiscussion({
      comments: { fromBob },
      viewer: signedIn,
      config: { maxCommentLength: 10 },
    });
    form("comment").write("1234567");
    expect(screen.queryByText("7/10")).toBeNull();

    form("comment").write("12345678");
    expect(screen.getByText("8/10")).toHaveAttribute("data-limit", "false");
    expect(textField("comment")).toHaveAccessibleDescription(/^\s*8\/10$/);
    expect(textField("comment")).toBeValid();

    form("comment").write("12345678901");
    expect(form("comment").text()).toBe("12345678901");
    // A limit on the field itself would make the browser cut the text.
    expect(textField("comment")).not.toHaveAttribute("maxlength");
    expect(textField("comment")).toBeInvalid();
    // The stylesheet colours the count by this.
    expect(screen.getByText("11/10")).toHaveAttribute("data-limit", "true");
  });

  it.each(["comment", "reply"] as const)(
    "a name over its limit is kept, marked and blocks a %s, until the reader signs in",
    async (kind) => {
      const { change, comment, form } = await openDiscussion({
        comments: { fromBob },
        config: { ...guestsAllowed, maxDisplayNameLength: 5 },
      });
      if (kind === "reply") comment("From Bob").press("Reply");
      form(kind).write("Hello");
      form(kind).writeGuestName("Sam");
      expect(screen.queryByText("3/5")).toBeNull();
      expect(form(kind).canSend()).toBe(true);

      form(kind).writeGuestName("Samantha");
      expect(form(kind).guestName()).toBe("Samantha");
      expect(nameField(kind)).not.toHaveAttribute("maxlength");
      expect(nameField(kind)).toBeInvalid();
      expect(nameField(kind)).toHaveAccessibleDescription(/^\s*8\/5$/);
      expect(form(kind).canSend()).toBe(false);

      await change({ viewer: signedIn });
      expect(form(kind).guestName()).toBeNull();
      expect(form(kind).canSend()).toBe(true);
    },
  );

  it.each(["ctrlKey", "metaKey"])("Enter with %s sends from the text", async (modifier) => {
    const { form, requests } = await openDiscussion({ comments: { fromBob }, viewer: signedIn });
    const shortcut = { key: "Enter", [modifier]: true };

    // Nothing to send yet, so nothing happens, not even an error.
    fireEvent.keyDown(textField("comment"), shortcut);
    expect(form("comment").error()).toBeNull();

    form("comment").write("Hello");
    // Enter alone is left to the browser, which breaks the line.
    expect(fireEvent.keyDown(textField("comment"), { key: "Enter" })).toBe(true);
    // A key held down, and a word still being composed.
    fireEvent.keyDown(textField("comment"), { ...shortcut, repeat: true });
    fireEvent.keyDown(textField("comment"), { ...shortcut, isComposing: true });
    await act(async () => {});
    expect(requests).not.toContain("create");

    fireEvent.keyDown(textField("comment"), shortcut);
    await waitFor(() => expect(count(requests, "create")).toBe(1));
  });

  it("the shortcut does nothing in the name", async () => {
    const { form, requests } = await openDiscussion({
      comments: { fromBob },
      config: guestsAllowed,
    });
    form("comment").write("Hello");
    form("comment").writeGuestName("Sam");
    fireEvent.keyDown(nameField("comment"), { key: "Enter", ctrlKey: true });
    await act(async () => {});
    expect(requests).not.toContain("create");
  });

  it("an error is read out with the fields, and marks the name only when it is about it", async () => {
    const { form } = await openDiscussion({
      comments: { fromBob },
      config: guestsAllowed,
      onRequest: (operation) => {
        if (operation === "create") throw new Error("private detail");
      },
    });
    expect(nameField("comment")).toBeRequired();

    form("comment").write("Hello");
    await form("comment").submit();
    expect(nameField("comment")).toHaveAccessibleDescription("Name cannot be empty");
    expect(nameField("comment")).toBeInvalid();
    expect(textField("comment")).toHaveAccessibleDescription("Name cannot be empty");
    expect(textField("comment")).toBeValid();

    form("comment").writeGuestName("Sam");
    expect(nameField("comment")).toBeValid();
    await form("comment").submit();
    await waitFor(() =>
      expect(nameField("comment")).toHaveAccessibleDescription(/^Something went wrong/),
    );
    expect(nameField("comment")).toBeValid();
  });

  it("a reply asks the browser to fill in the guest's name", async () => {
    const { comment } = await openDiscussion({ comments: { fromBob }, config: guestsAllowed });
    comment("From Bob").press("Reply");
    expect(nameField("reply")).toHaveAttribute("autocomplete", "name");
    expect(nameField("comment")).not.toHaveAttribute("autocomplete");
  });

  it("a filled-in name that the reader clears stays empty", async () => {
    const { comment, form, isOpen } = await openDiscussion({
      comments: { fromBob },
      config: guestsAllowed,
    });
    comment("From Bob").press("Reply");
    form("reply").write("Hello");
    form("reply").writeGuestName("Sam");
    await form("reply").submit();
    await waitFor(() => expect(isOpen("reply")).toBe(false));
    expect(form("comment").guestName()).toBe("Sam");

    form("comment").writeGuestName("");
    expect(form("comment").guestName()).toBe("");
  });

  it("a signed-in reader needs no name where guests are allowed", async () => {
    const { form, requests } = await openDiscussion({
      comments: { fromBob },
      viewer: signedIn,
      config: guestsAllowed,
    });
    form("comment").write("Hello");
    await form("comment").submit();
    expect(form("comment").error()).toBeNull();
    expect(requests).toContain("create");
  });
});

describe("opening and closing", () => {
  it("Reply and Edit open ready to type, after any text", async () => {
    const { comment } = await openDiscussion({
      comments: { fromAlice, fromBob },
      viewer: signedIn,
    });
    comment("From Bob").press("Reply");
    expect(textField("reply")).toHaveFocus();

    comment("From Alice").press("Edit");
    expect(textField("edit")).toHaveFocus();
    expect(textField("edit").selectionStart).toBe("From Alice".length);
    expect(textField("edit").selectionEnd).toBe("From Alice".length);
  });

  it.each([
    ["Reply", "Reply form"],
    ["Delete", "Delete comment"],
  ] as const)("%s opens below the comment and its time", async (action, label) => {
    const { comment } = await openDiscussion({ comments: { fromAlice }, viewer: signedIn });
    const card = screen.getByText("From Alice").closest<HTMLElement>('[role="article"]')!;
    comment("From Alice").press(action);

    const form = within(card).getByRole("form", { name: label });
    const time = card.querySelector("time")!;
    expect(time.compareDocumentPosition(form)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it("Escape keeps a reply that has only a guest's name, until the guest signs in", async () => {
    const { change, comment, form, isOpen } = await openDiscussion({
      comments: { fromBob },
      config: guestsAllowed,
    });
    comment("From Bob").press("Reply");
    form("reply").writeGuestName("Sam");
    form("reply").pressEscape();
    expect(isOpen("reply")).toBe(true);

    await change({ viewer: signedIn });
    form("reply").pressEscape();
    expect(isOpen("reply")).toBe(false);
  });

  it.each([
    ["comment", "Post", "Posting"],
    ["reply", "Reply", "Replying"],
  ] as const)("while a %s is sending, its fields are shut and %s says %s", async (...names) => {
    const [kind, before, during] = names;
    const sending = held();
    const { comment, form, isOpen } = await openDiscussion({
      comments: { fromBob },
      config: guestsAllowed,
      onRequest: (operation) => (operation === "create" ? sending.promise : undefined),
    });
    if (kind === "reply") comment("From Bob").press("Reply");
    form(kind).write("Hello");
    form(kind).writeGuestName("Sam");
    expect(buttons(kind).at(-1)).toBe(before);

    await form(kind).submit();
    expect(buttons(kind).at(-1)).toBe(during);
    expect(form(kind).isSending()).toBe(true);
    expect(form(kind).canSend()).toBe(false);
    expect(nameField(kind)).toBeDisabled();
    form(kind).pressEscape();
    expect(isOpen(kind)).toBe(true);

    await sending.release();
  });

  it("a shut form gives its reason in the empty field, or beside the text", async () => {
    const { change, comment, form } = await openDiscussion({
      comments: { fromBob },
      config: guestsAllowed,
    });
    const reason = "This discussion is locked";
    comment("From Bob").press("Reply");
    form("reply").write("Half written");
    await change({ locked: true });

    expect(textField("comment")).toHaveAttribute("placeholder", reason);
    expect(within(textField("comment").form!).queryByText(reason)).toBeNull();
    expect(nameField("comment")).toBeDisabled();

    expect(within(textField("reply").form!).getByText(reason)).toBeVisible();
    expect(form("reply").text()).toBe("Half written");
    expect(form("reply").canSend()).toBe(false);
  });

  it("a form shut while it saves gives no reason unless the save fails", async () => {
    const saving = held();
    const { change, comment, form } = await openDiscussion({
      comments: { fromAlice },
      viewer: signedIn,
      onRequest: (operation) => (operation === "update" ? saving.promise : undefined),
    });
    comment("From Alice").press("Edit");
    form("edit").write("Changed");
    await form("edit").submit();
    await change({ viewer: null });
    expect(screen.queryByText(/signed out/)).toBeNull();

    await saving.fail();
    await waitFor(() => expect(form("edit").error()).toMatch(/^Something went wrong/));
    form("edit").pressEscape();
    expect(form("edit").text()).toBe("Changed");
  });
});

describe("a refresh that fails", () => {
  it.each([
    ["reply", "Reply", "From Bob"],
    ["edit", "Edit", "From Alice"],
  ] as const)("leaves a %s as it was, and so does the retry", async (kind, action, text) => {
    const retry = held();
    const { comment, form, requests } = await openDiscussion({
      comments: { fromAlice, fromBob },
      viewer: signedIn,
      onRequest: (operation, sent) => {
        if (operation !== "getRoots" || count(sent, operation) === 1) return;
        if (count(sent, operation) === 2) throw new Error("down");
        return retry.promise;
      },
    });
    comment(text).press(action);
    form(kind).write("Half written");
    const field = textField(kind);
    const isSame = () => {
      expect(textField(kind)).toBe(field);
      expect(form(kind).text()).toBe("Half written");
    };

    form("comment").write("Refresh");
    await form("comment").submit();
    const again = await screen.findByRole("button", { name: "Try again" });
    isSame();

    fireEvent.click(again);
    expect(await screen.findByRole("button", { name: "Trying again" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    isSame();

    await retry.release();
    await screen.findByText("Refresh");
    expect(screen.queryByRole("button", { name: /^Try/ })).toBeNull();
    expect(count(requests, "getRoots")).toBe(3);
    isSame();
  });
});

describe("focus after sending", () => {
  /**
   * Sends a comment. A browser drops focus from a field as it is shut and jsdom does not, so the
   * field gives it up just before.
   */
  async function send() {
    const sending = held();
    const { form } = await openDiscussion({
      comments: { fromBob },
      viewer: signedIn,
      onRequest: (operation) => (operation === "create" ? sending.promise : undefined),
    });
    form("comment").write("Hello");
    textField("comment").focus();
    textField("comment").blur();
    await form("comment").submit();
    expect(document.body).toHaveFocus();
    return { form, sending };
  }

  it("returns to the text after a failure", async () => {
    const { sending } = await send();
    await sending.fail();
    await waitFor(() => expect(textField("comment")).toHaveFocus());
  });

  it("stays where the reader has moved it", async () => {
    const { form, sending } = await send();
    const menu = screen.getByRole("combobox", { name: "Sort comments" });
    menu.focus();
    await sending.fail();
    await waitFor(() => expect(form("comment").error()).not.toBeNull());
    expect(menu).toHaveFocus();
  });

  it("is not taken after a success", async () => {
    const { form, sending } = await send();
    await sending.release();
    await waitFor(() => expect(form("comment").text()).toBe(""));
    expect(document.body).toHaveFocus();
  });

  it("is not taken by an error that stopped the comment from being sent", async () => {
    const { form } = await openDiscussion({ comments: { fromBob }, config: guestsAllowed });
    form("comment").write("Hello");
    await form("comment").submit();
    expect(form("comment").error()).toBe("Name cannot be empty");
    expect(document.body).toHaveFocus();
  });
});

describe("focus after loading", () => {
  /** Root, with one reply on screen and two more at each press. */
  const fiveReplies: Record<string, ThreadSpec> = {
    root: {
      ...fromBob,
      ago: "5h",
      replies: Array.from({ length: 5 }, (_, index) => ({
        author: bob,
        ago: `${60 - index}m`,
        body: `Reply ${index + 1}`,
      })),
    },
  };
  const config = { replyPreviewSize: 1, replyFetchSize: 10, replyRevealIncrement: 2 };
  const button = (name: string) => screen.findByRole("button", { name });

  /** Presses a button as the keyboard does, with focus on it. */
  async function press(name: string) {
    const target = await button(name);
    target.focus();
    fireEvent.click(target);
    return target;
  }

  it("stays on Load more replies, then goes to the first new reply of the last load", async () => {
    await openDiscussion({ comments: fiveReplies, config });
    const more = await press("Load more replies");
    await screen.findByText("Reply 3");
    expect(more).toHaveFocus();

    fireEvent.click(more);
    const card = (await screen.findByText("Reply 4")).closest<HTMLElement>('[role="article"]')!;
    expect(more).not.toBeInTheDocument();
    expect(card).toHaveFocus();

    // It takes focus this once, and is no stop for the Tab key later.
    act(() => card.blur());
    expect(card).not.toHaveAttribute("tabindex");
  });

  it("follows failed replies to Try again, and back once they load", async () => {
    await openDiscussion({
      comments: fiveReplies,
      config,
      onRequest: (operation, sent) => {
        if (operation === "getReplies" && count(sent, operation) < 3) throw new Error("down");
      },
    });
    await press("Load more replies");
    const first = await button("Try again");
    expect(first).toHaveFocus();

    fireEvent.click(first);
    await waitFor(() => expect(first).not.toBeInTheDocument());
    const second = await button("Try again");
    expect(second).toHaveFocus();

    fireEvent.click(second);
    await screen.findByText("Reply 3");
    expect(await button("Load more replies")).toHaveFocus();
  });

  it("replies take no focus from elsewhere", async () => {
    await openDiscussion({ comments: fiveReplies, config, viewer: signedIn });
    textField("comment").focus();
    fireEvent.click(await button("Load more replies"));
    await screen.findByText("Reply 3");
    fireEvent.click(await button("Load more replies"));
    await screen.findByText("Reply 5");
    expect(textField("comment")).toHaveFocus();
  });

  it.each(["stays on", "has left"])(
    "comments that fail twice give focus to the new Try again if the reader %s it",
    async (reader) => {
      const second = held();
      await openDiscussion({
        comments: { fromBob },
        viewer: signedIn,
        onRequest: (operation, sent) => {
          if (operation !== "getRoots") return;
          if (count(sent, operation) === 1) throw new Error("down");
          return second.promise;
        },
      });
      const retry = await press("Try again");
      await waitFor(() => expect(retry).not.toBeInTheDocument());
      if (reader === "has left") textField("comment").focus();

      await second.fail();
      const again = await button("Try again");
      expect(reader === "has left" ? textField("comment") : again).toHaveFocus();
    },
  );
});

describe("a new comment", () => {
  const cardOf = (text: string) => screen.getByText(text).closest('[role="article"]')!;

  afterEach(() => {
    delete (Element.prototype as Partial<Element>).scrollIntoView;
  });

  it.each([
    ["scrolls into view when it is below the window", 5000, 1],
    ["leaves the page where it is when it can be seen", 100, 0],
  ])("%s", async (_what, top, scrolls) => {
    const scrolled: Element[] = [];
    Element.prototype.scrollIntoView = function () {
      scrolled.push(this);
    };
    const { form } = await openDiscussion({ comments: { fromBob }, viewer: signedIn });
    // jsdom does no layout, so the test places every element.
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue({
      top,
      bottom: top + 100,
    } as DOMRect);

    form("comment").write("Brand new");
    await form("comment").submit();
    await screen.findByText("Brand new");
    await waitFor(() => expect(cardOf("Brand new")).toHaveAttribute("data-highlighted", "true"));
    expect(scrolled).toEqual(scrolls ? [cardOf("Brand new")] : []);
  });

  it.each(["animationEnd", "animationCancel"] as const)(
    "is highlighted and announced until %s",
    async (event) => {
      const { announcement, form } = await openDiscussion({
        comments: { fromBob },
        viewer: signedIn,
      });
      form("comment").write("Brand new");
      await form("comment").submit();
      await waitFor(() => expect(announcement()).toBe("Comment posted"));
      expect(cardOf("Brand new")).toHaveAttribute("data-highlighted", "true");
      expect(cardOf("From Bob")).toHaveAttribute("data-highlighted", "false");

      // The card listens for the browser's own event, which has a lowercase name.
      const card = cardOf("Brand new");
      fireEvent(card, createEvent(event.toLowerCase(), card, { bubbles: true }));
      expect(card).toHaveAttribute("data-highlighted", "false");
      expect(announcement()).toBe("");
    },
  );
});

describe("help", () => {
  const information = { title: "Rules", body: "Be kind.\nStay on topic.\n\nNo spoilers." };
  const formatting = { title: "Formatting", formats: [{ label: "Bold", syntax: "**text**" }] };
  const formHelp = { information, formatting };

  const helpButton = (kind: keyof typeof textFields, name = "Rules, Formatting") =>
    within(textField(kind).form!).getByRole("button", { name });
  const helpOf = (kind: keyof typeof textFields, name?: string) =>
    document.getElementById(helpButton(kind, name).getAttribute("popovertarget")!)!;

  /** jsdom has no popovers. This stands in for one that the browser is showing. */
  function show(help: HTMLElement) {
    let open = true;
    const matches = help.matches.bind(help);
    Object.assign(help, {
      showPopover: () => (open = true),
      hidePopover: () => (open = false),
      matches: (selector: string) => (selector === ":popover-open" ? open : matches(selector)),
    });
    return { isOpen: () => open };
  }

  it("is in every form, under a button named by its titles", async () => {
    const { comment } = await openDiscussion({
      comments: { fromAlice, fromBob },
      viewer: signedIn,
      config: { formHelp },
    });
    comment("From Bob").press("Reply");
    comment("From Alice").press("Edit");

    for (const kind of ["comment", "reply", "edit"] as const) {
      const paragraphs = [...helpOf(kind).querySelectorAll("p")].map((each) => each.textContent);
      expect(paragraphs).toEqual([
        "Rules",
        "Be kind.\nStay on topic.",
        "No spoilers.",
        "Formatting",
      ]);
      expect(within(helpOf(kind)).getByText("Bold")).toBeInTheDocument();
      expect(within(helpOf(kind)).getByText("**text**")).toBeInTheDocument();
      expect(helpOf(kind)).toHaveAttribute("aria-label", "Rules, Formatting");
    }
  });

  it.each([
    ["Rules", { information }],
    ["Formatting", { formatting }],
  ])("can be the %s alone, and there is no button without any", async (title, only) => {
    const { change } = await openDiscussion({
      comments: { fromBob },
      viewer: signedIn,
      config: { formHelp: only },
    });
    expect(helpOf("comment", title)).toHaveTextContent(new RegExp(`^${title}`));
    expect(helpOf("comment", title).children).toHaveLength(1);

    await change({ config: {} });
    expect(buttons("comment")).toEqual(["Post"]);
  });

  it("opens by press, hover or keyboard, and keeps focus in the text", async () => {
    await openDiscussion({ comments: { fromBob }, viewer: signedIn, config: { formHelp } });
    // The browser does the opening, from these attributes.
    expect(helpButton("comment")).toHaveAttribute("popovertargetaction", "show");
    expect(helpButton("comment")).toHaveAttribute("interestfor", helpOf("comment").id);
    expect(helpOf("comment")).toHaveAttribute("popover", "auto");
    // A keyboard can reach it, to scroll it.
    expect(helpOf("comment")).toHaveAttribute("tabindex", "0");
    // Cancelled, so the press does not move focus.
    expect(fireEvent.mouseDown(helpButton("comment"))).toBe(false);
  });

  it("Escape closes the help first, then the form", async () => {
    const { comment, form, isOpen } = await openDiscussion({
      comments: { fromBob },
      viewer: signedIn,
      config: { formHelp },
    });
    comment("From Bob").press("Reply");
    const help = show(helpOf("reply"));

    // Cancelled, so that a dialog around the discussion does not close as well.
    expect(form("reply").pressEscape()).toBe(false);
    expect(help.isOpen()).toBe(false);
    expect(isOpen("reply")).toBe(true);

    form("reply").pressEscape();
    expect(isOpen("reply")).toBe(false);
  });

  it("closes when focus leaves the form, and not before", async () => {
    await openDiscussion({ comments: { fromBob }, viewer: signedIn, config: { formHelp } });
    const help = show(helpOf("comment"));
    textField("comment").focus();
    helpOf("comment").focus();
    expect(help.isOpen()).toBe(true);

    screen.getByRole("combobox", { name: "Sort comments" }).focus();
    expect(help.isOpen()).toBe(false);
  });
});
