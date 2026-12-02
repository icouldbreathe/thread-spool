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
 * A form's surface. The buttons shade their disabled and hover colours from
 * `--_thread-spool-form-surface`, which a form paints behind them and which lies
 * lighter than the page on a light one, so they are shown on it, not on the page.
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

/** Post, Reply and Save. Busy, it keeps its colour and the label says what is under way. */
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

/** A commit that removes something. It is disabled only while it is busy. */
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

/** Cancel is outlined and quiet, and is disabled while the form's write is running. */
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
