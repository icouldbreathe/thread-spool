import type { Meta, StoryObj } from "@storybook/react-vite";
import { Composer } from "@/react/ui/forms/Composer";
import { ComponentFixture } from "./ComponentFixture";
import { withThreadSpoolRoot } from "../components/withThreadSpoolRoot";
import { connectedFormArgTypes, type ConnectedFormArgs } from "./connectedFormArgs";

function ComposerExample(fixture: ConnectedFormArgs) {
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
  argTypes: connectedFormArgTypes,
} satisfies Meta<typeof ComposerExample>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const SignInRequired: Story = {
  name: "Sign in required",
  args: { viewer: "guest", allowAnonymous: false },
};
