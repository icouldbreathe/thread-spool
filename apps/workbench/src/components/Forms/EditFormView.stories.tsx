import preview from "#.storybook/preview";
import { useState } from "react";
import { fn } from "storybook/test";
import { EditFormView, type EditFormViewProps } from "@/react/ui/forms/edit/EditFormView";
import { withThreadSpoolRoot } from "../withThreadSpoolRoot";

function ControlledForm(props: EditFormViewProps) {
  const [input, setInput] = useState(props.input);
  return (
    <EditFormView
      {...props}
      input={input}
      onInputChange={(value) => {
        setInput(value);
        props.onInputChange(value);
      }}
    />
  );
}

const meta = preview.meta({
  component: EditFormView,
  tags: ["autodocs"],
  decorators: [withThreadSpoolRoot],
  args: {
    input: "A comment, edited before it is saved.",
    unchanged: false,
    loading: false,
    errorMsg: null,
    maxCommentLength: 1000,
    onInputChange: fn(),
    onSubmit: fn((event) => event.preventDefault()),
    onCancel: fn(),
  },
  argTypes: {
    input: { control: false },
    formHelp: { control: false },
    className: { control: false },
    errorMsg: { control: "text" },
    onInputChange: { control: false },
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
          "Drawn from props. The library's EditForm wires it; the Pages playground shows it working.",
      },
    },
  },
});
export const Default = meta.story();
export const Unchanged = meta.story({
  args: { input: "A comment, as it was saved.", unchanged: true },
});
export const Pending = meta.story({ args: { loading: true } });
export const Error = meta.story({ args: { errorMsg: "Could not save the edit" } });
