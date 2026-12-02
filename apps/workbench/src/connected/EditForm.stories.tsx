import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import EditForm from "@/react/ui/forms/edit/EditForm";
import { withThreadSpoolRoot } from "../components/withThreadSpoolRoot";
import { enterText } from "../storyInput";
import { ConnectedForm } from "./ConnectedForm";
import { connectedFormArgTypes, type ConnectedFormArgs } from "./connectedFormArgs";

function EditFormExample(fixture: ConnectedFormArgs) {
  return (
    <ConnectedForm name="edit" {...fixture}>
      {(view, close) => <EditForm comment={view.comment} onClose={close} />}
    </ConnectedForm>
  );
}

/** Wired to the fixture; Components/Forms/EditFormView draws it from props. */
const meta = {
  component: EditFormExample,
  decorators: [withThreadSpoolRoot],
  args: { viewer: "alice", allowAnonymous: true },
  argTypes: connectedFormArgTypes,
} satisfies Meta<typeof EditFormExample>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = {};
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
