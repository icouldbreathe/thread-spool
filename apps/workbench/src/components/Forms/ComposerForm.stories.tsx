import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { ComposerForm, type ComposerFormProps } from "@/react/ui/forms/ComposerForm";
import { withThreadSpoolRoot } from "../withThreadSpoolRoot";
import { formHelpSamples, longFormHelp } from "../../fixture/formHelp";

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
  component: ComposerForm,
  tags: ["autodocs"],
  decorators: [withThreadSpoolRoot],
  args: {
    input: "",
    displayName: "Guest",
    showGuestName: true,
    loading: false,
    errorMsg: null,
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
    errorMsg: { control: "text" },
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
export const MaximumLength: Story = {
  name: "Maximum length",
  args: { input: "12345", displayName: "Alice", maxCommentLength: 5, maxDisplayNameLength: 5 },
};

// The bar, and the help button in it, shows once the form has text.
const helpArgs = { input: "A draft to show the help beside" };
export const FormattingHelp: Story = {
  name: "Formatting help",
  args: { ...helpArgs, formHelp: formHelpSamples.formatting },
};
export const RulesHelp: Story = {
  name: "Rules help",
  args: { ...helpArgs, formHelp: formHelpSamples.rules },
};
export const RulesAndFormattingHelp: Story = {
  name: "Rules and formatting help",
  args: { ...helpArgs, formHelp: formHelpSamples.both },
};
export const LongHelp: Story = {
  name: "Long help",
  args: { ...helpArgs, formHelp: longFormHelp },
  // Opened on load, so the scrollbar is there to see.
  play: async ({ canvas, userEvent }) => {
    const name = new RegExp(`^${longFormHelp.information.title}`);
    await userEvent.click(await canvas.findByRole("button", { name }));
  },
};
