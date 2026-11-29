import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import {
  ComposerForm,
  type ComposerFormProps,
} from "../../../../packages/thread-spool/src/react/ui/forms/ComposerForm";
import { withThreadSpoolRoot } from "./withThreadSpoolRoot";

function ControlledForm(props: ComposerFormProps) {
  const [input, setInput] = useState(props.input);
  const [displayName, setDisplayName] = useState(props.displayName);
  return (
    <ComposerForm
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
  title: "Components/Forms/ComposerForm",
  component: ComposerForm,
  decorators: [withThreadSpoolRoot],
  args: {
    input: "",
    displayName: "Guest",
    showGuestName: true,
    loading: false,
    errorMsg: null,
    successMsg: null,
    maxCommentLength: 1000,
    maxDisplayNameLength: 50,
    onInputChange: fn(),
    onDisplayNameChange: fn(),
    onSubmit: fn((event) => event.preventDefault()),
  },
  argTypes: {
    input: { control: false },
    displayName: { control: false },
    header: { control: false },
    onInputChange: { control: false },
    onDisplayNameChange: { control: false },
    onSubmit: { control: false },
    maxCommentLength: { control: { type: "number", min: 1 } },
  },
  render: (args) => <ControlledForm {...args} />,
} satisfies Meta<typeof ComposerForm>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Interactive: Story = { name: "Interactive form" };
export const WithHeader: Story = {
  name: "Form with header",
  args: { showGuestName: false, header: <p>Supplied header</p> },
};
export const Error: Story = {
  args: { input: "Retained draft", errorMsg: "Name cannot be empty", displayName: "" },
};
export const Pending: Story = { args: { input: "Posting draft", loading: true } };
export const Success: Story = { args: { successMsg: "Posted!" } };
export const MaximumLength: Story = {
  args: { input: "12345", displayName: "Alice", maxCommentLength: 5, maxDisplayNameLength: 5 },
};
