import preview from "#.storybook/preview";
import { useState } from "react";
import { fn } from "storybook/test";
import {
  RootCommentFormView,
  type RootCommentFormViewProps,
} from "@/react/ui/forms/create/RootCommentFormView";
import { withThreadSpoolRoot } from "../withThreadSpoolRoot";

function ControlledForm(props: RootCommentFormViewProps) {
  const [input, setInput] = useState(props.input);
  const [displayName, setDisplayName] = useState(props.displayName);

  return (
    <RootCommentFormView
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
  component: RootCommentFormView,
  tags: ["autodocs"],
  decorators: [withThreadSpoolRoot],
  args: {
    input: "",
    displayName: "Guest",
    showGuestName: true,
    loading: false,
    errorMsg: null,
    maxCommentLength: 1000,
    maxDisplayNameLength: 30,
    onInputChange: fn(),
    onDisplayNameChange: fn(),
    onSubmit: fn((event) => event.preventDefault()),
  },
  argTypes: {
    input: { control: false },
    displayName: { control: false },
    header: { control: false },
    errorMsg: { control: "text" },
    onInputChange: { control: false },
    onDisplayNameChange: { control: false },
    onSubmit: { control: false },
    maxCommentLength: { control: { type: "number", min: 1 } },
  },
  render: (args) => <ControlledForm {...args} />,
  parameters: {
    docs: {
      description: {
        component:
          "Drawn from props; Connected/Composer wires it to the fixture with the session row.",
      },
    },
  },
});

export const Interactive = meta.story({ name: "Interactive form" });

export const WithHeader = meta.story({
  name: "Form with header",
  args: { showGuestName: false, header: <p>Supplied header</p> },
});

export const Error = meta.story({
  args: { input: "Retained draft", errorMsg: "Name cannot be empty", displayName: "" },
});
export const Pending = meta.story({ args: { input: "Posting draft", loading: true } });

export const MaximumLength = meta.story({
  name: "Maximum length",
  args: { input: "12345", displayName: "Alice", maxCommentLength: 5, maxDisplayNameLength: 5 },
});
