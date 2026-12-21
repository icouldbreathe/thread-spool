import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import ThreadSpool from "@/react/ThreadSpool";
import type { ThreadSpoolAdapter } from "@/core/types";
import { deferred, lifecycleAdapter } from "./helpers/lifecycle";
import { makeViewer } from "./helpers/viewer";

afterEach(cleanup);

function discussion(adapter: ThreadSpoolAdapter, locked = false) {
  return (
    <ThreadSpool
      adapter={adapter}
      discussionId="discussion"
      config={{ allowAnonymous: true }}
      locked={locked}
    />
  );
}

const composer = () => within(screen.getByRole("form", { name: "Comment form" }));
const withViewer = (permissions: Parameters<typeof makeViewer>[0]) =>
  lifecycleAdapter({ getViewer: vi.fn().mockResolvedValue(makeViewer(permissions)) });

it("shuts the comment form with a reason when the viewer may not comment", async () => {
  render(discussion(withViewer({ permissions: { canComment: false } })));
  await screen.findByText("discussion newest 1");

  await waitFor(() =>
    expect(composer().getByRole("textbox", { name: "Comment text" })).toBeDisabled(),
  );
  expect(composer().getByRole("textbox", { name: "Comment text" })).toHaveAttribute(
    "placeholder",
    "You can’t comment in this discussion",
  );

  expect(composer().getByRole("button", { name: "Post" })).toBeDisabled();
  // Replying is a separate permission.
  expect(screen.getAllByRole("button", { name: "Reply" }).length).toBeGreaterThan(0);
});

it("offers no Reply when the viewer may not reply, and keeps the comment form", async () => {
  render(discussion(withViewer({ permissions: { canReply: false } })));
  await screen.findByText("discussion newest 1");

  await waitFor(() => expect(screen.queryByRole("button", { name: "Reply" })).toBeNull());
  expect(composer().getByRole("textbox", { name: "Comment text" })).toBeEnabled();
});

it("does not say a viewer who may not comment is commenting", async () => {
  const adapter = withViewer({ permissions: { canComment: false } });
  render(
    <ThreadSpool
      adapter={adapter}
      session={{ sessionKey: "ada", user: { displayName: "Ada" } }}
      discussionId="discussion"
    />,
  );

  expect(await screen.findByText("Signed in as")).toBeInTheDocument();
  expect(screen.queryByText("Commenting as")).toBeNull();
});

it("offers the forms while the viewer loads and hides Edit and Delete", async () => {
  const request = deferred<ReturnType<typeof makeViewer>>();
  const adapter = lifecycleAdapter({ getViewer: vi.fn().mockReturnValue(request.promise) });

  render(discussion(adapter));
  await screen.findByText("discussion newest 1");

  expect(composer().getByRole("textbox", { name: "Comment text" })).toBeEnabled();
  expect(screen.getAllByRole("button", { name: "Reply" }).length).toBeGreaterThan(0);
  expect(screen.queryByRole("button", { name: "Edit" })).toBeNull();
  expect(screen.queryByRole("button", { name: "Delete" })).toBeNull();
});

it("offers the forms when the viewer fails to load", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});

  const adapter = lifecycleAdapter({ getViewer: vi.fn().mockRejectedValue(new Error("down")) });
  render(discussion(adapter));
  await screen.findByText("discussion newest 1");
  await waitFor(() => expect(adapter.getViewer).toHaveBeenCalled());

  expect(composer().getByRole("textbox", { name: "Comment text" })).toBeEnabled();
  expect(screen.getAllByRole("button", { name: "Reply" }).length).toBeGreaterThan(0);
  expect(screen.queryByRole("button", { name: "Edit" })).toBeNull();
});

it("asks for the viewer of an anonymous visitor too", async () => {
  const adapter = lifecycleAdapter();
  render(discussion(adapter));
  await screen.findByText("discussion newest 1");

  await waitFor(() =>
    expect(adapter.getViewer).toHaveBeenCalledWith(
      expect.objectContaining({ discussionId: "discussion" }),
    ),
  );
});

it("lets the host's lock win over a viewer who may comment and reply", async () => {
  render(discussion(withViewer({ moderator: true }), true));
  await screen.findByText("discussion newest 1");

  expect(composer().getByRole("textbox", { name: "Comment text" })).toHaveAttribute(
    "placeholder",
    "This discussion is locked",
  );

  expect(screen.queryByRole("button", { name: "Reply" })).toBeNull();
});

it("shuts an open reply form when the viewer stops being allowed to reply", async () => {
  const viewers = [makeViewer(), makeViewer({ permissions: { canReply: false } })];
  const adapter = lifecycleAdapter({
    getViewer: vi.fn(
      async () => viewers.shift() ?? makeViewer({ permissions: { canReply: false } }),
    ),
  });

  const view = (sessionKey: string) => (
    <ThreadSpool
      adapter={adapter}
      session={{ sessionKey, user: null }}
      discussionId="discussion"
      config={{ allowAnonymous: true }}
    />
  );

  const { rerender } = render(view("first"));
  await screen.findByText("discussion newest 1");
  fireEvent.click((await screen.findAllByRole("button", { name: "Reply" }))[0]);

  const form = await screen.findByRole("form", { name: "Reply form" });
  fireEvent.change(within(form).getByRole("textbox", { name: "Reply" }), {
    target: { value: "Half written" },
  });

  rerender(view("second"));

  await waitFor(() => expect(within(form).getByRole("textbox", { name: "Reply" })).toBeDisabled());
  expect(within(form).getByText("You can’t reply in this discussion")).toBeInTheDocument();
  expect(within(form).getByRole("textbox", { name: "Reply" })).toHaveValue("Half written");
});
