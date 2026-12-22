import { makeViewer } from "./helpers/viewer";
import { ThreadSpool } from "@/index";
import { lifecycleAdapter } from "./helpers/lifecycle";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { SessionControls } from "@/react/ui/session/SessionControls";
import { SessionProvider } from "@/react/client/context/SessionContext";
import primitives from "@/react/ui/primitives/primitives.module.css";

const viewerControls = (avatarUrl?: string) => (
  <SessionProvider
    session={{ sessionKey: "ada", user: { displayName: "ada lovelace", avatarUrl } }}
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
    <SessionProvider session={{ sessionKey: "lena", user: { displayName: "Lena Fischer" } }}>
      <SessionControls viewerId={viewerId} />
    </SessionProvider>,
  );

  // Without an id the avatar keeps the plain accent.
  expect(screen.getByText("L").parentElement!.getAttribute("data-shade")).toBe(shade);
});

it("takes the composer's viewer id from the viewer, once it arrives", async () => {
  const adapter = lifecycleAdapter(
    {
      getViewer: vi.fn().mockResolvedValue(makeViewer({ id: "c", windowSeconds: 60 })),
    },
    0,
  );

  render(
    <ThreadSpool
      adapter={adapter}
      discussionId="viewer-shade"
      session={{ sessionKey: "lena", user: { displayName: "Lena Fischer" } }}
    />,
  );

  const avatar = screen.getByText("L").parentElement!;
  expect(avatar).not.toHaveAttribute("data-shade");
  await waitFor(() => expect(avatar).toHaveAttribute("data-shade", "3"));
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

const composer = (user: { displayName: string } | null) => (
  <ThreadSpool
    adapter={lifecycleAdapter({}, 0)}
    discussionId="composer-avatars"
    session={{ sessionKey: user ? "ada" : null, user, onSignIn: vi.fn() }}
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
