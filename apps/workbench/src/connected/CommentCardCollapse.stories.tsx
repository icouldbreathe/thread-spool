import preview from "#.storybook/preview";
import { expect } from "storybook/test";
import CommentCard from "@/react/ui/comments/card/CommentCard";
import { ComponentFixture } from "./ComponentFixture";
import { withThreadSpoolRoot } from "../components/withThreadSpoolRoot";

type Args = {
  /** A thread of the edge-case dataset. */
  thread: "text-tall-list" | "text-tall-code" | "text-at-limit";
  collapseLongComments: boolean;
  collapsedCommentLines: number;
  highlighted: boolean;
};

function CollapseExample({
  thread,
  collapseLongComments,
  collapsedCommentLines,
  highlighted,
}: Args) {
  return (
    <ComponentFixture
      seed={{ dataset: "edgeCases", thread }}
      threadConfig={{ collapseLongComments, collapsedCommentLines }}
    >
      {(view) => (
        <CommentCard node={{ kind: "comment", view, replies: null }} isHighlighted={highlighted} />
      )}
    </ComponentFixture>
  );
}

const meta = preview.meta({
  component: CollapseExample,
  decorators: [withThreadSpoolRoot],
  args: {
    thread: "text-tall-list",
    collapseLongComments: true,
    collapsedCommentLines: 14,
    highlighted: false,
  },
  argTypes: {
    thread: {
      control: "select",
      options: ["text-tall-list", "text-tall-code", "text-at-limit"],
    },
    collapseLongComments: { control: "boolean" },
    collapsedCommentLines: { control: { type: "number", min: 1, step: 1 } },
    highlighted: { control: "boolean" },
  },
});

/** The body element the card cuts short: it is the one that carries the focus by script. */
const body = (canvasElement: HTMLElement) =>
  canvasElement.querySelector<HTMLElement>('.thread-spool-comment [tabindex="-1"]')!;

/** A line of the body's own text, in pixels. */
const lineHeight = (element: HTMLElement) => parseFloat(getComputedStyle(element).lineHeight);

/** Cut at the configured lines, faded, with a button to show the rest. */
export const TallList = meta.story({
  name: "Tall list",
  play: async ({ canvas, canvasElement }) => {
    await canvas.findByRole("button", { name: "Show more" });
    const element = body(canvasElement);
    await expect(element).toHaveAttribute("data-collapsed", "true");
    // Fourteen lines of the body's text, with the rest cut off behind a mask.
    await expect(Math.abs(element.clientHeight - 14 * lineHeight(element))).toBeLessThan(1);
    await expect(element.scrollHeight).toBeGreaterThan(element.clientHeight);
    await expect(getComputedStyle(element).maskImage).not.toBe("none");
  },
});

/** The button shows the whole body and hands focus to it. Ends expanded. */
export const Expanding = meta.story({
  play: async ({ canvas, canvasElement, userEvent }) => {
    const button = await canvas.findByRole("button", { name: "Show more" });
    const element = body(canvasElement);
    const cutHeight = element.clientHeight;

    await userEvent.click(button);

    await expect(canvas.queryByRole("button", { name: "Show more" })).not.toBeInTheDocument();
    await expect(element).not.toHaveAttribute("data-collapsed");
    await expect(element.clientHeight).toBeGreaterThan(cutHeight);
    await expect(getComputedStyle(element).maskImage).toBe("none");
    await expect(element).toHaveFocus();
    await expect(canvas.getByText("Item 24")).toBeVisible();
  },
});

/** A code block is as tall as its lines, whatever its character count. */
export const TallCode = meta.story({
  name: "Tall code block",
  args: { thread: "text-tall-code" },
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole("button", { name: "Show more" })).toBeVisible();
  },
});

/** Fewer lines kept in view. */
export const SixLines = meta.story({
  name: "Six lines",
  args: { collapsedCommentLines: 6 },
  play: async ({ canvas, canvasElement }) => {
    await canvas.findByRole("button", { name: "Show more" });
    const element = body(canvasElement);
    await expect(Math.abs(element.clientHeight - 6 * lineHeight(element))).toBeLessThan(1);
  },
});

/**
 * A body inside the margin past its lines is shown whole: the button would hide a few lines.
 * The list is 28 lines tall, past 24 but not past the quarter more (30) that collapses it.
 */
export const WithinTheMargin = meta.story({
  name: "Within the margin",
  args: { collapsedCommentLines: 24 },
  play: async ({ canvas, canvasElement }) => {
    await canvas.findByText("Item 24");
    await expect(canvas.queryByRole("button", { name: "Show more" })).not.toBeInTheDocument();
    await expect(body(canvasElement)).not.toHaveAttribute("data-collapsed");
  },
});

/** Collapsing off: the whole body, however tall. */
export const Off = meta.story({
  args: { collapseLongComments: false },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("Item 24")).toBeVisible();
    await expect(canvas.queryByRole("button", { name: "Show more" })).not.toBeInTheDocument();
  },
});

/** A comment its writer has just posted starts whole. */
export const NewlyPosted = meta.story({
  name: "Newly posted",
  args: { highlighted: true },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("Item 24")).toBeVisible();
    await expect(canvas.queryByRole("button", { name: "Show more" })).not.toBeInTheDocument();
  },
});
