import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import {
  CommentComposerView,
  type CommentComposerViewProps,
} from "../../../../packages/thread-spool/src/react/ui/forms/CommentComposerView";
import { withThreadSpoolRoot } from "./withThreadSpoolRoot";

function ControlledComposer(props: CommentComposerViewProps) {
  const [input, setInput] = useState(props.input);
  const [displayName, setDisplayName] = useState(props.displayName);
  return (
    <CommentComposerView
      {...props}
      input={input}
      displayName={displayName}
      onInputChange={(value) => {
        setInput(value);
        props.onInputChange(value);
      }}
      onDisplayNameChange={(value) => {
        setDisplayName(value);
        props.onDisplayNameChange(value);
      }}
    />
  );
}

const meta = {
  title: "Components/Forms/CommentComposerView",
  component: CommentComposerView,
  decorators: [withThreadSpoolRoot],
  args: {
    input: "",
    displayName: "Guest",
    viewer: null,
    loading: false,
    errorMsg: null,
    successMsg: null,
    maxCommentLength: 1000,
    maxDisplayNameLength: 50,
    onInputChange: fn(),
    onDisplayNameChange: fn(),
    onSubmit: fn((event) => event.preventDefault()),
    onSignOut: fn(),
  },
  argTypes: {
    input: { control: false },
    displayName: { control: false },
    viewer: { control: false },
    onInputChange: { control: false },
    onDisplayNameChange: { control: false },
    onSubmit: { control: false },
    onSignOut: { control: false },
    maxCommentLength: { control: { type: "number", min: 1 } },
  },
  render: (args) => <ControlledComposer {...args} />,
} satisfies Meta<typeof CommentComposerView>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Interactive: Story = { name: "Interactive composer" };
export const SignedIn: Story = {
  name: "Signed-in composer",
  args: { viewer: { displayName: "Alice" } },
};
export const Error: Story = {
  args: { input: "Retained draft", errorMsg: "Name cannot be empty", displayName: "" },
};
export const Pending: Story = { args: { input: "Posting draft", loading: true } };
export const Success: Story = { args: { successMsg: "Posted!" } };
export const MaximumLength: Story = {
  args: { input: "12345", displayName: "Alice", maxCommentLength: 5, maxDisplayNameLength: 5 },
};
