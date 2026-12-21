import preview from "#.storybook/preview";
import LoadingIndicator from "@/react/ui/primitives/LoadingIndicator";
import { withThreadSpoolRoot } from "../withThreadSpoolRoot";

const meta = preview.meta({
  component: LoadingIndicator,
  tags: ["autodocs"],
  parameters: { layout: "centered" },
  decorators: [withThreadSpoolRoot],
});

export const ThreadArc = meta.story({
  name: "Thread arc",
});
