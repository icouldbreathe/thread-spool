import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import ReplyForm from "@/react/ui/forms/ReplyForm";
import { withThreadSpoolRoot } from "../withThreadSpoolRoot";
import { enterText } from "../../storyInput";
import { formHelpSamples, longFormHelp } from "../../fixture/formHelp";
import { ConnectedForm } from "./ConnectedForm";
import { connectedFormArgTypes, type ConnectedFormArgs } from "./connectedFormArgs";

function ReplyFormExample(fixture: ConnectedFormArgs) {
  return (
    <ConnectedForm name="reply" {...fixture}>
      {(view, close) => <ReplyForm parentId={view.comment.id} onCancel={close} onSuccess={close} />}
    </ConnectedForm>
  );
}

const meta = {
  tags: ["connected"],
  component: ReplyFormExample,
  decorators: [withThreadSpoolRoot],
  args: { viewer: "alice", allowAnonymous: true },
  argTypes: connectedFormArgTypes,
} satisfies Meta<typeof ReplyFormExample>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const RulesHelp: Story = {
  name: "Rules help",
  args: { formHelp: formHelpSamples.rules },
};
export const LongHelp: Story = {
  name: "Long help",
  args: { formHelp: longFormHelp },
  // Opened on load, so the scrollbar is there to see.
  play: async ({ canvas, userEvent }) => {
    const name = new RegExp(`^${longFormHelp.information.title}`);
    await userEvent.click(await canvas.findByRole("button", { name }));
  },
};
export const Pending: Story = {
  args: { writeDelayMs: 30000 },
  play: async ({ canvas, userEvent }) => {
    await enterText(await canvas.findByRole("textbox", { name: "Reply" }), "Pending reply");
    await userEvent.click(canvas.getByRole("button", { name: "Reply" }));
    await expect(canvas.getByRole("textbox", { name: "Reply" })).toBeDisabled();
  },
};
export const Error: Story = {
  args: { failure: { target: "create", kind: "invalid-input" } },
  play: async ({ canvas, userEvent }) => {
    await enterText(await canvas.findByRole("textbox", { name: "Reply" }), "Retained reply");
    await userEvent.click(canvas.getByRole("button", { name: "Reply" }));
    await expect(await canvas.findByRole("alert")).toHaveTextContent(
      "Check your input and try again.",
    );
  },
};
export const Cancellation: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByRole("button", { name: "Cancel" }));
    await expect(canvas.getByRole("button", { name: "Open reply form" })).toBeVisible();
  },
};
export const Completion: Story = {
  play: async ({ canvas, userEvent }) => {
    await enterText(await canvas.findByRole("textbox", { name: "Reply" }), "Completed reply");
    await userEvent.click(canvas.getByRole("button", { name: "Reply" }));
    await expect(
      await canvas.findByRole("button", { name: "Open reply form" }, { timeout: 3000 }),
    ).toBeVisible();
  },
};
