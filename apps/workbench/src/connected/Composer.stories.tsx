import type { Meta, StoryObj } from "@storybook/react-vite";
import { Composer } from "@/react/ui/forms/Composer";
import { ComponentFixture } from "./ComponentFixture";
import { withThreadSpoolRoot } from "../components/withThreadSpoolRoot";
import type { ThreadSpoolConfig } from "@icouldbreathe/thread-spool";
import type { FixtureFailure } from "../fixture/runtime";

/** The fixture setup the composer stories take as args. */
type ComposerArgs = {
  viewer: "alice" | "guest";
  allowAnonymous: boolean;
  formHelp?: ThreadSpoolConfig["formHelp"];
  failure?: FixtureFailure;
  writeDelayMs?: number;
};

function ComposerExample(fixture: ComposerArgs) {
  return <ComponentFixture {...fixture}>{() => <Composer />}</ComponentFixture>;
}

/**
 * Wired to the fixture: the session row and the root comment form.
 * Components/Forms/RootCommentFormView draws the form from props.
 */
const meta = {
  component: ComposerExample,
  decorators: [withThreadSpoolRoot],
  args: { viewer: "alice", allowAnonymous: true },
  // The docgen reads `viewer` as plain text, and `failure` is set by stories.
  argTypes: {
    viewer: { control: "radio", options: ["alice", "guest"] },
    failure: { control: false },
  },
} satisfies Meta<typeof ComposerExample>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const SignInRequired: Story = {
  name: "Sign in required",
  args: { viewer: "guest", allowAnonymous: false },
};
