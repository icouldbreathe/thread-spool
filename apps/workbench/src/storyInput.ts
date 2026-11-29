import { expect, fireEvent, waitFor } from "storybook/test";

/**
 * Fill a controlled field with one input event.
 *
 * Storybook 10.6's instrumented `userEvent.type` writes the DOM value in a way
 * React 19 never reads back, so every keystroke is lost and a submit button that
 * depends on the state stays disabled. `fireEvent.input` goes through the native
 * value setter, which React treats like a real edit. Real keystrokes stay covered
 * by the browser spec, which drives the page with Playwright.
 */
export async function enterText(input: HTMLElement, text: string) {
  fireEvent.input(input, { target: { value: text } });
  await waitFor(() => expect(input).toHaveValue(text));
}
