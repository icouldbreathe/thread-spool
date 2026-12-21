import preview from "#.storybook/preview";
import { FormHelpButton } from "@/react/ui/forms/controls/FormHelpButton";
import { withThreadSpoolRoot } from "../withThreadSpoolRoot";
import { formHelpSamples, longFormHelp } from "../../fixture/formHelp";

const meta = preview.meta({
  component: FormHelpButton,
  tags: ["autodocs"],
  decorators: [withThreadSpoolRoot],
  args: { help: formHelpSamples.formatting, popoverRef: null },
  argTypes: { popoverRef: { control: false } },
});

export const FormattingHelp = meta.story({ name: "Formatting help" });

export const RulesHelp = meta.story({
  name: "Rules help",
  args: { help: formHelpSamples.rules },
});

export const RulesAndFormattingHelp = meta.story({
  name: "Rules and formatting help",
  args: { help: formHelpSamples.both },
});

export const LongHelp = meta.story({
  name: "Long help",
  args: { help: longFormHelp },
  // Opened on load, so the scrollbar is there to see.
  play: async ({ canvas, userEvent }) => {
    const name = new RegExp(`^${longFormHelp.information.title}`);
    await userEvent.click(await canvas.findByRole("button", { name }));
  },
});
