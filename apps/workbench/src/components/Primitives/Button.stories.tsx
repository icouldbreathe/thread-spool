import preview from "#.storybook/preview";
import type { CSSProperties, ReactNode } from "react";
import { fn } from "storybook/test";
import Button from "@/react/ui/primitives/Button";
import { withThreadSpoolRoot } from "../withThreadSpoolRoot";

const meta = preview.meta({
  component: Button,
  tags: ["autodocs"],
  args: {
    type: "button",
    children: "Post",
    onClick: fn(),
  },
  argTypes: {
    type: { control: "radio", options: ["button", "submit"] },
    variant: { control: "radio", options: ["commit", "destructive", "cancel", "retry"] },
    busy: { control: "boolean" },
    disabled: { control: "boolean" },
    children: { control: "text" },
    onClick: { control: false },
  },
  parameters: {
    layout: "centered",
    docs: {
      description: {
        component:
          "The boxed button the forms and the retry block share. Each variant is shown at rest and in the states it takes in the library: unavailable, or busy while its action runs.",
      },
    },
  },
  decorators: [withThreadSpoolRoot],
});

/**
 * A form's surface, from which the buttons shade their disabled and hover colours. It is lighter
 * than a light page, so the buttons are shown on it.
 */
const surfaceStyle: CSSProperties = {
  display: "flex",
  flexWrap: "wrap",
  gap: "1.5rem",
  padding: "1rem 1.25rem",
  borderRadius: "var(--_thread-spool-radius)",
  background: "var(--_thread-spool-form-surface)",
};

const stateStyle: CSSProperties = {
  display: "flex",
  flexDirection: "column",
  alignItems: "flex-start",
  gap: "0.5rem",
};

const captionStyle: CSSProperties = {
  color: "var(--thread-spool-secondary)",
  fontSize: "var(--_thread-spool-type-meta)",
};

function State({ caption, children }: { caption: string; children: ReactNode }) {
  return (
    <div style={stateStyle}>
      {children}
      <span style={captionStyle}>{caption}</span>
    </div>
  );
}

function Surface({ children }: { children: ReactNode }) {
  return <div style={surfaceStyle}>{children}</div>;
}

export const Default = meta.story();

export const Commit = meta.story({
  render: () => (
    <Surface>
      <State caption="Rest">
        <Button type="submit">Post</Button>
      </State>
      <State caption="Disabled">
        <Button type="submit" disabled>
          Post
        </Button>
      </State>
      <State caption="Busy">
        <Button type="submit" disabled busy>
          Posting
        </Button>
      </State>
    </Surface>
  ),
});

export const Destructive = meta.story({
  render: () => (
    <Surface>
      <State caption="Rest">
        <Button type="submit" variant="destructive">
          Delete
        </Button>
      </State>
      <State caption="Busy">
        <Button type="submit" variant="destructive" disabled busy>
          Deleting
        </Button>
      </State>
    </Surface>
  ),
});

export const Cancel = meta.story({
  render: () => (
    <Surface>
      <State caption="Rest">
        <Button type="button" variant="cancel">
          Cancel
        </Button>
      </State>
      <State caption="Disabled">
        <Button type="button" variant="cancel" disabled>
          Cancel
        </Button>
      </State>
    </Surface>
  ),
});

/** Retry stays focusable while it runs, so it is marked `aria-disabled`, not disabled. */
export const Retry = meta.story({
  render: () => (
    <Surface>
      <State caption="Rest">
        <Button type="button" variant="retry">
          Try again
        </Button>
      </State>
      <State caption="Busy">
        <Button type="button" variant="retry" aria-disabled busy>
          Trying again
        </Button>
      </State>
    </Surface>
  ),
});
