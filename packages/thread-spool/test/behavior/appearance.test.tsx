import { fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { bob, openDiscussion, type ThreadSpec } from "./helpers/openDiscussion";

type LiveThread = Exclude<ThreadSpec, { deleted: true }>;

/** Opens a discussion with one comment, which says Hello unless told otherwise. */
const openComment = (
  comment: Partial<LiveThread>,
  options: Omit<Parameters<typeof openDiscussion>[0], "comments"> = {},
) =>
  openDiscussion({
    comments: { one: { author: bob, ago: "5m", body: "Hello", ...comment } },
    ...options,
  });

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("times", () => {
  const now = new Date("2026-06-15T12:00:00Z");
  const full = (time: string) => new Date(time).toLocaleString("en");
  const time = () => document.querySelector("time")!;
  const footer = () => time().parentElement!;

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"], now });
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
});
