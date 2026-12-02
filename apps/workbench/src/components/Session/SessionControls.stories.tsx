import type { ComponentProps } from "react";
import { useArgs } from "storybook/preview-api";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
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
const meta = {
  component: SessionControls,
  tags: ["autodocs"],
  argTypes: { defaultAvatarUrl: { control: "text" } },
  decorators: [withThreadSpoolRoot],
  args: { signedIn: false, actionsAvailable: true },
  render: function Render(args: Args) {
    const [, updateArgs] = useArgs<Args>();
    return (
      <SessionProvider
        session={{
          sessionKey: args.signedIn ? "alice" : null,
          viewer: args.signedIn ? { displayName: "Alice Marlowe" } : null,
          onSignIn: args.actionsAvailable
            ? () => {
                signIn();
                updateArgs({ signedIn: true });
              }
            : undefined,
          onSignOut: args.actionsAvailable
            ? () => {
                signOut();
                updateArgs({ signedIn: false });
              }
            : undefined,
        }}
      >
        <SessionControls defaultAvatarUrl={args.defaultAvatarUrl} />
      </SessionProvider>
    );
  },
} satisfies Meta<Args>;
export default meta;
type Story = StoryObj<Args>;
export const Guest: Story = {};
export const SignedIn: Story = { name: "Signed in", args: { signedIn: true } };
export const WithoutActions: Story = {
  name: "Without actions",
  args: { signedIn: true, actionsAvailable: false },
};
