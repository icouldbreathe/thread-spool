import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import EditForm from "@/react/ui/forms/EditForm";
import { withThreadSpoolRoot } from "../withThreadSpoolRoot";
import { enterText } from "../../storyInput";
import { formHelpSamples } from "../../fixture/formHelp";
import { ConnectedForm } from "./ConnectedForm";
import { connectedFormArgTypes, type ConnectedFormArgs } from "./connectedFormArgs";

function EditFormExample(fixture: ConnectedFormArgs) {
  return (
    <ConnectedForm name="edit" {...fixture}>
      {(view, close) => <EditForm comment={view.comment} onClose={close} />}
    </ConnectedForm>
  );
}

const meta = {
  tags: ["connected"],
  component: EditFormExample,
  decorators: [withThreadSpoolRoot],
  args: { viewer: "alice", allowAnonymous: true },
  argTypes: connectedFormArgTypes,
} satisfies Meta<typeof EditFormExample>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const RulesAndFormattingHelp: Story = {
  name: "Rules and formatting help",
  args: { formHelp: formHelpSamples.both },
};
export const Pending: Story = {
  args: { writeDelayMs: 30000 },
  play: async ({ canvas, userEvent }) => {
    await enterText(
      await canvas.findByRole("textbox", { name: "Edit your comment" }),
      "Pending edit",
    );
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    await expect(canvas.getByRole("textbox", { name: "Edit your comment" })).toBeDisabled();
  },
};
export const Error: Story = {
  args: { failure: { target: "update", kind: "forbidden" } },
  play: async ({ canvas, userEvent }) => {
    await enterText(
      await canvas.findByRole("textbox", { name: "Edit your comment" }),
      "Retained edit",
    );
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    await expect(await canvas.findByRole("alert")).toHaveTextContent("You don’t have permission");
  },
};
export const Cancellation: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByRole("button", { name: "Cancel" }));
    await expect(canvas.getByRole("button", { name: "Open edit form" })).toBeVisible();
  },
};
export const Completion: Story = {
  play: async ({ canvas, userEvent }) => {
    await enterText(
      await canvas.findByRole("textbox", { name: "Edit your comment" }),
      "Completed edit",
    );
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    await expect(
      await canvas.findByRole("button", { name: "Open edit form" }, { timeout: 3000 }),
    ).toBeVisible();
  },
};
