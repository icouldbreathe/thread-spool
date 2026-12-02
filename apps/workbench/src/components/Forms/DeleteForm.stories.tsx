import preview from "#.storybook/preview";
import { fn } from "storybook/test";
import DeleteForm from "@/react/ui/forms/delete/DeleteForm";
import { withThreadSpoolRoot } from "../withThreadSpoolRoot";

const meta = preview.meta({
  component: DeleteForm,
  tags: ["autodocs"],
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
  parameters: {
    docs: {
      description: {
        component: "The confirmation on its own. The connected flow is under CommentCard.",
      },
    },
  },
});

export const Question = meta.story({ name: "Default" });

export const Pending = meta.story({
  args: { loading: true },
});

/** The failure shows under the question, and the same button retries. */
export const Error = meta.story({
  args: { errorMsg: "We couldn’t confirm that the request completed." },
});

export const NarrowColumn = meta.story({
  name: "Narrow column",
  args: {
    errorMsg:
      "Something went wrong while deleting the comment. Check the discussion before trying again.",
  },
  render: (args) => (
    <div style={{ inlineSize: "16rem" }}>
      <DeleteForm {...args} />
    </div>
  ),
});
