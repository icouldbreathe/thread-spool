import { ThreadSpool } from "@/index";
import { lifecycleAdapter } from "./helpers/lifecycle";
import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { SessionControls } from "@/react/ui/session/SessionControls";
import { SessionProvider } from "@/react/client/context/SessionContext";
import { PresentationProvider } from "@/react/ui/context/PresentationContext";
import type { SignInPromptProps } from "@/react/ui/types";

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
  expect(screen.getByRole("form", { name: "Comment form" })).toContainElement(
    screen.getByRole("button", { name: "Sign out" }),
  );
  rerender(view(false));
  expect(screen.getByRole("textbox", { name: "Comment text" })).toBe(input);
  expect(input).toHaveValue("Keep this draft across auth changes");
  expect(screen.getByRole("textbox", { name: "Name" })).toHaveValue("Guest name");
  expect(screen.getByRole("form", { name: "Comment form" })).not.toContainElement(
    screen.getByRole("button", { name: "Sign in" }),
  );
});
