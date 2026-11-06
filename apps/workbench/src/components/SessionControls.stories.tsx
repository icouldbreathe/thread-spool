import { useArgs } from "storybook/preview-api";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { SessionProvider } from "../../../../packages/thread-spool/src/react/client/context/SessionContext";
import { SessionControls } from "../../../../packages/thread-spool/src/react/ui/session/SessionControls";
import { withThreadSpoolRoot } from "./withThreadSpoolRoot";

type Args = { signedIn: boolean; actionsAvailable: boolean };
const signIn = fn().mockName("sign in");
const signOut = fn().mockName("sign out");
const meta = {
  title: "Components/Session/SessionControls",
  decorators: [withThreadSpoolRoot],
  args: { signedIn: false, actionsAvailable: true },
  render: function Render(args: Args) {
    const [, updateArgs] = useArgs<Args>();
    return (
      <SessionProvider
        session={{
          sessionKey: args.signedIn ? "alice" : null,
          viewer: args.signedIn ? { displayName: "Alice" } : null,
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
        <SessionControls />
      </SessionProvider>
    );
  },
} satisfies Meta<Args>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Guest: Story = {};
export const SignedIn: Story = { args: { signedIn: true } };
export const WithoutActions: Story = { args: { signedIn: true, actionsAvailable: false } };
