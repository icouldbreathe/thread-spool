import { ThreadSpool } from "@/index";
import { lifecycleAdapter } from "./helpers/lifecycle";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { SessionControls } from "@/react/ui/session/SessionControls";
import { SessionProvider } from "@/react/client/context/SessionContext";
import { PresentationProvider } from "@/react/ui/context/PresentationContext";
import type { SignInPromptProps } from "@/react/ui/types";
import primitives from "@/react/ui/primitives/primitives.module.css";

it("invokes host sign-in and sign-out callbacks as the shared session changes", () => {
  const onSignIn = vi.fn();
  const onSignOut = vi.fn();
  const view = (signedIn: boolean) => (
    <SessionProvider
      session={{
        sessionKey: signedIn ? "alice" : null,
        viewer: signedIn ? { displayName: "Alice" } : null,
        onSignIn,
        onSignOut,
      }}
    >
      <SessionControls />
    </SessionProvider>
  );
  const { rerender } = render(view(false));
  fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
  expect(onSignIn).toHaveBeenCalledOnce();
  rerender(view(true));
  expect(screen.getByText("Alice")).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Sign in" })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Sign out" }));
  expect(onSignOut).toHaveBeenCalledOnce();
});

it("keeps the host sign-in prompt replacement and omits unavailable auth actions", () => {
  function Prompt({ onSignIn, className }: SignInPromptProps) {
    return (
      <aside className={className}>
        <button type="button" onClick={onSignIn}>
          Host login
        </button>
      </aside>
    );
  }
  const onSignIn = vi.fn();
  const { rerender } = render(
    <SessionProvider session={{ sessionKey: null, viewer: null, onSignIn }}>
      <PresentationProvider components={{ SignInPrompt: Prompt }}>
        <SessionControls />
      </PresentationProvider>
    </SessionProvider>,
  );
  fireEvent.click(screen.getByRole("button", { name: "Host login" }));
  expect(onSignIn).toHaveBeenCalledOnce();
  rerender(
    <SessionProvider session={{ sessionKey: null, viewer: null }}>
      <SessionControls />
    </SessionProvider>,
  );
  expect(screen.queryByRole("button")).toBeNull();
});

it("preserves unfinished form input when the host signs in and out", () => {
  const adapter = lifecycleAdapter({}, 0);
  const view = (signedIn: boolean) => (
    <ThreadSpool
      adapter={adapter}
      discussionId="auth-draft"
      session={{
        sessionKey: signedIn ? "alice" : null,
        viewer: signedIn ? { displayName: "Alice" } : null,
        onSignIn: vi.fn(),
        onSignOut: vi.fn(),
      }}
      config={{ allowAnonymous: true }}
    />
  );
  const { rerender } = render(view(false));
  const input = screen.getByRole("textbox", { name: "Comment text" });
  fireEvent.change(input, { target: { value: "Keep this draft across auth changes" } });
  fireEvent.change(screen.getByRole("textbox", { name: "Name" }), {
    target: { value: "Guest name" },
  });
  rerender(view(true));
  expect(screen.getByRole("textbox", { name: "Comment text" })).toBe(input);
  expect(input).toHaveValue("Keep this draft across auth changes");
  expect(screen.queryByRole("textbox", { name: "Name" })).toBeNull();
  // The session row sits above the writing line, outside the form itself.
  expect(screen.getByRole("button", { name: "Sign out" })).toBeVisible();
  rerender(view(false));
  expect(screen.getByRole("textbox", { name: "Comment text" })).toBe(input);
  expect(input).toHaveValue("Keep this draft across auth changes");
  expect(screen.getByRole("textbox", { name: "Name" })).toHaveValue("Guest name");
  expect(screen.getByRole("button", { name: "Sign in" })).toBeVisible();
});

const viewerControls = (avatarUrl?: string) => (
  <SessionProvider
    session={{ sessionKey: "ada", viewer: { displayName: "ada lovelace", avatarUrl } }}
  >
    <SessionControls />
  </SessionProvider>
);

it("shows a viewer without a picture their initial", () => {
  const { container } = render(viewerControls());
  expect(screen.getByText("A")).toBeInTheDocument();
  expect(container.querySelector("img")).toBeNull();
});

it.each([
  ["b", "2"],
  [undefined, null],
])("shades the viewer by the account id %j", (viewerId, shade) => {
  render(
    <SessionProvider session={{ sessionKey: "lena", viewer: { displayName: "Lena Fischer" } }}>
      <SessionControls viewerId={viewerId} />
    </SessionProvider>,
  );
  // Without an id the avatar keeps the plain accent.
  expect(screen.getByText("L").parentElement!.getAttribute("data-shade")).toBe(shade);
});

it("takes the composer's viewer id from the policy, once it arrives", async () => {
  const adapter = lifecycleAdapter(
    {
      getViewerCommentPolicy: vi
        .fn()
        .mockResolvedValue({ viewerId: "c", canModerate: false, editWindowSeconds: 60 }),
    },
    0,
  );
  render(
    <ThreadSpool
      adapter={adapter}
      discussionId="viewer-shade"
      session={{ sessionKey: "lena", viewer: { displayName: "Lena Fischer" } }}
    />,
  );
  const avatar = screen.getByText("L").parentElement!;
  expect(avatar).not.toHaveAttribute("data-shade");
  await waitFor(() => expect(avatar).toHaveAttribute("data-shade", "3"));
});

it("asks for no policy on behalf of a signed-out visitor's composer", async () => {
  const getViewerCommentPolicy = vi.fn();
  render(
    <ThreadSpool
      adapter={lifecycleAdapter({ getViewerCommentPolicy }, 0)}
      discussionId="signed-out"
      session={{ sessionKey: null, viewer: null }}
      config={{ allowAnonymous: true }}
    />,
  );
  await act(async () => {});
  expect(getViewerCommentPolicy).not.toHaveBeenCalled();
});

it("falls back to the initial when the viewer's picture fails", () => {
  const { container } = render(viewerControls("https://example.com/gone.png"));
  expect(screen.queryByText("A")).toBeNull();
  fireEvent.error(container.querySelector("img")!);
  expect(container.querySelector("img")).toBeNull();
  expect(screen.getByText("A")).toBeInTheDocument();
});

it("asks again for a server-rendered picture that failed before hydration", async () => {
  const url = "https://example.com/gone.png";
  const container = document.createElement("div");
  container.innerHTML = renderToString(viewerControls(url));
  document.body.append(container);
  // What a browser reports for an image that has already failed.
  const complete = vi.spyOn(HTMLImageElement.prototype, "complete", "get").mockReturnValue(true);
  const width = vi.spyOn(HTMLImageElement.prototype, "naturalWidth", "get").mockReturnValue(0);
  const source = vi.spyOn(HTMLImageElement.prototype, "src", "set");

  const root = await act(async () => hydrateRoot(container, viewerControls(url)));

  expect(source).toHaveBeenCalledWith(url);
  act(() => root.unmount());
  container.remove();
  complete.mockRestore();
  width.mockRestore();
  source.mockRestore();
});

const composer = (viewer: { displayName: string } | null) => (
  <ThreadSpool
    adapter={lifecycleAdapter({}, 0)}
    discussionId="composer-avatars"
    session={{ sessionKey: viewer ? "ada" : null, viewer, onSignIn: vi.fn() }}
    config={{
      allowAnonymous: true,
      defaultAuthenticatedAvatarUrl: "https://example.com/member.png",
      defaultGuestAvatarUrl: "https://example.com/guest.png",
    }}
  />
);

it("stands the host's default in for a viewer without a picture", () => {
  const { container } = render(composer({ displayName: "Ada" }));
  const picture = container.querySelector("img")!;
  expect(picture).toHaveAttribute("src", "https://example.com/member.png");
  fireEvent.error(picture);
  expect(screen.getByText("A")).toBeInTheDocument();
});

it("shows no avatar for a guest in the composer", () => {
  const { container } = render(composer(null));
  expect(screen.getByRole("button", { name: "Sign in" })).toBeInTheDocument();
  expect(screen.getByText("guest")).toBeInTheDocument();
  expect(container.querySelector("img")).toBeNull();
  expect(container.querySelector(`.${primitives.avatar}`)).toBeNull();
});
