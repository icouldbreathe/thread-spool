import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import type { ThreadSpoolConfig } from "@icouldbreathe/thread-spool";
import { enterText } from "../storyInput";
import { Composer } from "../../../../packages/thread-spool/src/react/ui/forms/Composer";
import EditForm from "../../../../packages/thread-spool/src/react/ui/forms/EditForm";
import ReplyForm from "../../../../packages/thread-spool/src/react/ui/forms/ReplyForm";
import { ComponentFixture } from "./ComponentFixture";
import { withThreadSpoolRoot } from "./withThreadSpoolRoot";
import { formHelpSamples, longFormHelp } from "../fixture/formHelp";
import type { FixtureFailure } from "../fixture/runtime";

type Args = {
  kind: "main" | "reply" | "edit";
  viewer: "alice" | "guest";
  allowAnonymous: boolean;
  formHelp?: ThreadSpoolConfig["formHelp"];
  failure?: FixtureFailure;
  writeDelayMs?: number;
};
function FormExample({ kind, ...fixture }: Args) {
  const [open, setOpen] = useState(true);
  return (
    <ComponentFixture {...fixture}>
      {(view) =>
        !open ? (
          <button type="button" onClick={() => setOpen(true)}>
            Open {kind} form
          </button>
        ) : kind === "main" ? (
          <Composer />
        ) : kind === "edit" ? (
          <EditForm comment={view.comment} onClose={() => setOpen(false)} />
        ) : (
          <ReplyForm
            parentId={view.comment.id}
            onCancel={() => setOpen(false)}
            onSuccess={() => setOpen(false)}
          />
        )
      }
    </ComponentFixture>
  );
}
const meta = {
  title: "Components/Forms/Connected forms",
  component: FormExample,
  decorators: [withThreadSpoolRoot],
  args: { kind: "reply", viewer: "alice", allowAnonymous: true },
  argTypes: { kind: { control: false }, failure: { control: false } },
} satisfies Meta<typeof FormExample>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Reply: Story = {};
export const Edit: Story = { args: { kind: "edit" } };
export const ComposerFormattingHelp: Story = {
  args: { kind: "main", formHelp: formHelpSamples.formatting },
};
export const ReplyRulesHelp: Story = { args: { formHelp: formHelpSamples.rules } };
export const EditRulesAndFormattingHelp: Story = {
  args: { kind: "edit", formHelp: formHelpSamples.both },
};
export const ReplyLongHelp: Story = {
  args: { formHelp: longFormHelp },
  // Opened on load, so the scrollbar is there to see.
  play: async ({ canvas, userEvent }) => {
    const name = new RegExp(`^${longFormHelp.information.title}`);
    await userEvent.click(await canvas.findByRole("button", { name }));
  },
};
export const SignInRequired: Story = {
  args: { kind: "main", viewer: "guest", allowAnonymous: false },
};
export const ReplyPending: Story = {
  args: { writeDelayMs: 30000 },
  play: async ({ canvas, userEvent }) => {
    await enterText(await canvas.findByRole("textbox", { name: "Reply" }), "Pending reply");
    await userEvent.click(canvas.getByRole("button", { name: "Reply" }));
    await expect(canvas.getByRole("textbox", { name: "Reply" })).toBeDisabled();
  },
};
export const EditPending: Story = {
  args: { kind: "edit", writeDelayMs: 30000 },
  play: async ({ canvas, userEvent }) => {
    await enterText(
      await canvas.findByRole("textbox", { name: "Edit your comment" }),
      "Pending edit",
    );
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    await expect(canvas.getByRole("textbox", { name: "Edit your comment" })).toBeDisabled();
  },
};
export const ReplyError: Story = {
  args: { failure: { target: "create", kind: "invalid-input" } },
  play: async ({ canvas, userEvent }) => {
    await enterText(await canvas.findByRole("textbox", { name: "Reply" }), "Retained reply");
    await userEvent.click(canvas.getByRole("button", { name: "Reply" }));
    await expect(await canvas.findByRole("alert")).toHaveTextContent(
      "Check your input and try again.",
    );
  },
};
export const EditError: Story = {
  args: { kind: "edit", failure: { target: "update", kind: "forbidden" } },
  play: async ({ canvas, userEvent }) => {
    await enterText(
      await canvas.findByRole("textbox", { name: "Edit your comment" }),
      "Retained edit",
    );
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    await expect(await canvas.findByRole("alert")).toHaveTextContent("You don’t have permission");
  },
};
export const ReplyCancellation: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByRole("button", { name: "Cancel" }));
    await expect(canvas.getByRole("button", { name: "Open reply form" })).toBeVisible();
  },
};
export const EditCancellation: Story = {
  args: { kind: "edit" },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByRole("button", { name: "Cancel" }));
    await expect(canvas.getByRole("button", { name: "Open edit form" })).toBeVisible();
  },
};
export const ReplyCompletion: Story = {
  play: async ({ canvas, userEvent }) => {
    await enterText(await canvas.findByRole("textbox", { name: "Reply" }), "Completed reply");
    await userEvent.click(canvas.getByRole("button", { name: "Reply" }));
    await expect(
      await canvas.findByRole("button", { name: "Open reply form" }, { timeout: 3000 }),
    ).toBeVisible();
  },
};
export const EditCompletion: Story = {
  args: { kind: "edit" },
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

export const ReadFailure: Story = {
  args: { failure: { target: "getRootComments", kind: "forbidden" } },
};
