import type { Meta, StoryObj } from "@storybook/react-vite";
import { FormHelpButton } from "@/react/ui/forms/controls/FormHelpButton";
import { withThreadSpoolRoot } from "../withThreadSpoolRoot";
import { formHelpSamples, longFormHelp } from "../../fixture/formHelp";

const meta = {
  component: FormHelpButton,
  tags: ["autodocs"],
  decorators: [withThreadSpoolRoot],
  args: { help: formHelpSamples.formatting, popoverRef: null },
  argTypes: { popoverRef: { control: false } },
} satisfies Meta<typeof FormHelpButton>;
export default meta;
type Story = StoryObj<typeof meta>;
export const FormattingHelp: Story = { name: "Formatting help" };
export const RulesHelp: Story = {
  name: "Rules help",
  args: { help: formHelpSamples.rules },
};
export const RulesAndFormattingHelp: Story = {
  name: "Rules and formatting help",
  args: { help: formHelpSamples.both },
};
export const LongHelp: Story = {
  name: "Long help",
  args: { help: longFormHelp },
  // Opened on load, so the scrollbar is there to see.
  play: async ({ canvas, userEvent }) => {
    const name = new RegExp(`^${longFormHelp.information.title}`);
    await userEvent.click(await canvas.findByRole("button", { name }));
  },
};
