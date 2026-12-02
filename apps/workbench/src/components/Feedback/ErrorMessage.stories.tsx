import preview from "#.storybook/preview";
import { fn } from "storybook/test";
import ErrorMessage from "@/react/ui/feedback/ErrorMessage";
import { withThreadSpoolRoot } from "../withThreadSpoolRoot";

const meta = preview.meta({
  component: ErrorMessage,
  tags: ["autodocs"],
  args: {
    message: "We couldn’t load comments. Please try again.",
  },
  argTypes: {
    message: { control: "text" },
    retry: { control: false },
    retrying: { control: "boolean" },
    variant: { control: "radio", options: ["block", "inline"] },
    className: { control: false },
  },
  parameters: { layout: "centered" },
  decorators: [withThreadSpoolRoot],
});

export const Block = meta.story({
  name: "Default",
  args: { retry: fn() },
});

export const Retrying = meta.story({
  args: { retry: fn(), retrying: true },
});

export const WithoutRetry = meta.story({ name: "Without retry" });

export const Inline = meta.story({
  args: { variant: "inline" },
});

export const LongMessage = meta.story({
  name: "Long message",
  args: {
    message:
      "We could not load this discussion because the connection ended before the server responded. Check your network and try again.",
    retry: fn(),
  },
});
