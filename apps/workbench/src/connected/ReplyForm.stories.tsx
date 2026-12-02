import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import ReplyForm from "@/react/ui/forms/create/ReplyForm";
import { withThreadSpoolRoot } from "../components/withThreadSpoolRoot";
import { enterText } from "../storyInput";
import { ConnectedForm } from "./ConnectedForm";
import { connectedFormArgTypes, type ConnectedFormArgs } from "./connectedFormArgs";

function ReplyFormExample(fixture: ConnectedFormArgs) {
  return (
    <ConnectedForm name="reply" {...fixture}>
      {(view, close) => <ReplyForm parentId={view.comment.id} onCancel={close} onSuccess={close} />}
    </ConnectedForm>
  );
}

/** Wired to the fixture; Components/Forms/ReplyFormView draws it from props. */
const meta = {
  component: ReplyFormExample,
  decorators: [withThreadSpoolRoot],
  args: { viewer: "alice", allowAnonymous: true },
  argTypes: connectedFormArgTypes,
} satisfies Meta<typeof ReplyFormExample>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = {};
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
