import preview from "#.storybook/preview";
import { useState, type ComponentProps } from "react";
import { useArgs } from "storybook/preview-api";
import { expect, fn } from "storybook/test";
import { SessionProvider } from "@/react/client/context/SessionContext";
import { SessionControls } from "@/react/ui/session/SessionControls";
import { withThreadSpoolRoot } from "../withThreadSpoolRoot";

type Args = ComponentProps<typeof SessionControls> & {
  /** Whether the viewer is signed in. */
  signedIn: boolean;
  /** Whether the host supplies the sign-in and sign-out actions. */
  actionsAvailable: boolean;
};
const signIn = fn().mockName("sign in");
const signOut = fn().mockName("sign out");
/**
 * The host's side: it keeps the session and answers Sign in and Sign out. The arg only seeds
 * it, because a story test has no channel to carry an args update back to the story.
 */
function Host({
  args,
  onSignedInChange,
}: {
  args: Args;
  onSignedInChange(signedIn: boolean): void;
}) {
  const [signedIn, setSignedIn] = useState(args.signedIn);
  const change = (next: boolean) => {
    setSignedIn(next);
    onSignedInChange(next);
  };
  return (
    <SessionProvider
      session={{
        sessionKey: signedIn ? "alice" : null,
        viewer: signedIn ? { displayName: "Alice Marlowe" } : null,
        onSignIn: args.actionsAvailable
          ? () => {
              signIn();
              change(true);
            }
          : undefined,
        onSignOut: args.actionsAvailable
          ? () => {
              signOut();
              change(false);
            }
          : undefined,
      }}
    >
      <SessionControls defaultAvatarUrl={args.defaultAvatarUrl} />
    </SessionProvider>
  );
}
const meta = preview.type<{ args: Args }>().meta({
  component: SessionControls,
  tags: ["autodocs"],
  argTypes: { defaultAvatarUrl: { control: "text" } },
  decorators: [withThreadSpoolRoot],
  args: { signedIn: false, actionsAvailable: true },
  render: function Render(args: Args) {
    const [, updateArgs] = useArgs<Args>();
    // A changed control builds the host again, seeded from it.
    return (
      <Host
        key={String(args.signedIn)}
        args={args}
        onSignedInChange={(signedIn) => updateArgs({ signedIn })}
      />
    );
  },
});
export const Guest = meta.story();
export const SignedIn = meta.story({ name: "Signed in", args: { signedIn: true } });
export const WithoutActions = meta.story({
  name: "Without actions",
  args: { signedIn: true, actionsAvailable: false },
});

/** The host answers Sign in and Sign out, and the controls follow the session it hands back. */
export const SigningInAndOut = meta.story({
  name: "Signing in and out",
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Sign in" }));
    await expect(await canvas.findByText("Alice Marlowe", { exact: true })).toBeVisible();
    await expect(canvas.queryByRole("form")).not.toBeInTheDocument();
    await userEvent.click(canvas.getByRole("button", { name: "Sign out" }));
    await expect(await canvas.findByRole("button", { name: "Sign in" })).toBeVisible();
  },
});
