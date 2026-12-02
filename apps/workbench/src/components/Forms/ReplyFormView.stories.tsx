import preview from "#.storybook/preview";
import { useState } from "react";
import { fn } from "storybook/test";
import { ReplyFormView, type ReplyFormViewProps } from "@/react/ui/forms/create/ReplyFormView";
import { withThreadSpoolRoot } from "../withThreadSpoolRoot";

function ControlledForm(props: ReplyFormViewProps) {
  const [input, setInput] = useState(props.input);
  const [displayName, setDisplayName] = useState(props.displayName);
  return (
    <ReplyFormView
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

const meta = preview.meta({
  component: ReplyFormView,
  tags: ["autodocs"],
  decorators: [withThreadSpoolRoot],
  args: {
    input: "",
    displayName: "Guest",
    showGuestName: false,
    signInRequired: false,
    loading: false,
    errorMsg: null,
    maxCommentLength: 1000,
    maxDisplayNameLength: 50,
    onInputChange: fn(),
    onDisplayNameChange: fn(),
    onSubmit: fn((event) => event.preventDefault()),
    onCancel: fn(),
  },
  argTypes: {
    input: { control: false },
    displayName: { control: false },
    formHelp: { control: false },
    className: { control: false },
    errorMsg: { control: "text" },
    onInputChange: { control: false },
    onDisplayNameChange: { control: false },
    onSubmit: { control: false },
    onCancel: { control: false },
    autoFocus: { table: { disable: true } },
    maxCommentLength: { control: { type: "number", min: 1 } },
  },
  // A docs page shows every story at once, so none takes focus there and scrolls the page to it.
  render: (args, { viewMode }) => <ControlledForm {...args} autoFocus={viewMode !== "docs"} />,
  parameters: {
    docs: {
      description: {
        component:
          "Drawn from props. The library's ReplyForm wires it; the Pages playground shows it working.",
      },
    },
  },
});
export const Default = meta.story();
export const GuestName = meta.story({
  name: "Guest name",
  args: { showGuestName: true },
});
export const SignInRequired = meta.story({
  name: "Sign in required",
  args: { showGuestName: true, signInRequired: true, displayName: "" },
});
export const Pending = meta.story({ args: { input: "Posting reply", loading: true } });
export const Error = meta.story({
  args: { input: "Retained reply", errorMsg: "Could not post the reply" },
});
