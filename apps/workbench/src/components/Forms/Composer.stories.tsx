import type { Meta, StoryObj } from "@storybook/react-vite";
import { Composer } from "@/react/ui/forms/Composer";
import { ComponentFixture } from "../ComponentFixture";
import { withThreadSpoolRoot } from "../withThreadSpoolRoot";
import { formHelpSamples } from "../../fixture/formHelp";
import { connectedFormArgTypes, type ConnectedFormArgs } from "./connectedFormArgs";

function ComposerExample(fixture: ConnectedFormArgs) {
  return <ComponentFixture {...fixture}>{() => <Composer />}</ComponentFixture>;
}

const meta = {
  tags: ["connected"],
  component: ComposerExample,
  decorators: [withThreadSpoolRoot],
  args: { viewer: "alice", allowAnonymous: true },
  argTypes: connectedFormArgTypes,
} satisfies Meta<typeof ComposerExample>;
export default meta;
type Story = StoryObj<typeof meta>;
export const FormattingHelp: Story = {
  name: "Formatting help",
  args: { formHelp: formHelpSamples.formatting },
};
export const SignInRequired: Story = {
  name: "Sign in required",
  args: { viewer: "guest", allowAnonymous: false },
};
/** The fixture cannot read its comments, so the composer shows that failure. */
export const ReadFailure: Story = {
  name: "Read failure",
  args: { failure: { target: "getRootComments", kind: "forbidden" } },
};
