import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import DeleteForm from "../../../../packages/thread-spool/src/react/ui/forms/DeleteForm";
import { withThreadSpoolRoot } from "./withThreadSpoolRoot";

/** The confirmation on its own. The connected flow is under CommentCard. */
const meta = {
  title: "Components/Forms/DeleteForm",
  component: DeleteForm,
  args: {
    loading: false,
    errorMsg: null,
    onConfirm: fn(),
    onCancel: fn(),
  },
  argTypes: {
    loading: { control: "boolean" },
    errorMsg: { control: "text" },
    onConfirm: { control: false },
    onCancel: { control: false },
  },
  decorators: [withThreadSpoolRoot],
} satisfies Meta<typeof DeleteForm>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Question: Story = {};

export const Pending: Story = {
  args: { loading: true },
};

/** The failure shows under the question, and the same button retries. */
export const Error: Story = {
  args: { errorMsg: "We couldn’t confirm that the request completed." },
};

export const NarrowColumn: Story = {
  args: {
    errorMsg:
      "Something went wrong while deleting the comment. Check the discussion before trying again.",
  },
  render: (args) => (
    <div style={{ inlineSize: "16rem" }}>
      <DeleteForm {...args} />
    </div>
  ),
};
