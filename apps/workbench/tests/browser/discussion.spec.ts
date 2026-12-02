import { expect, test } from "@playwright/test";
import { control, storyUrl } from "./stories.js";

test("harness preserves live work and resets only the chosen instance", async ({ page }) => {
  test.slow();
  // The "Root comments" control belongs to the generated dataset, which the story does not start on.
  await page.goto("/?path=/story/pages--independent-instances&args=dataset:generated");
  const canvas = page.frameLocator("#storybook-preview-iframe");
  const day = canvas.locator('[data-fixture="default"]');
  const second = canvas.locator('[data-fixture="second"]');
  const form = day.getByRole("form", { name: "Comment form", exact: true });
  const input = form.getByRole("textbox", { name: "Comment text", exact: true });
  await input.fill("Persisted in this runtime");
  await form.getByRole("button", { name: "Post", exact: true }).click();
  await expect(day.getByText("Persisted in this runtime", { exact: true })).toBeVisible();
  await input.fill("Unfinished input");
  await page.getByRole("tab", { name: /Controls/ }).click();
  await control(page, "Preset").getByRole("combobox").selectOption("dark");
  await day.getByRole("button", { name: "Sign out", exact: true }).click();
  await expect(input).toHaveValue("Unfinished input");
  await control(page, "Request delay (ms)").getByRole("spinbutton").fill("100");
  const otherInput = second.getByRole("textbox", { name: "Comment text", exact: true });
  await otherInput.fill("Other runtime input");
  await day.getByRole("button", { name: "Reset data", exact: true }).click();
  await expect(input).toHaveValue("");
  await expect(day.getByText("Persisted in this runtime", { exact: true })).toHaveCount(0);
  // The resting composer shows the guest name once the writing line has focus.
  await input.focus();
  await expect(day.getByRole("textbox", { name: "Name", exact: true })).toBeVisible();
  await expect(control(page, "Preset").getByRole("combobox")).toHaveValue("dark");
  await expect(control(page, "Request delay (ms)").getByRole("spinbutton")).toHaveValue("100");
  await expect(otherInput).toHaveValue("Other runtime input");
  await control(page, "Root comments").getByRole("spinbutton").fill("0");
  await control(page, "Root comments").getByRole("spinbutton").press("Tab");
  await expect(day.getByText("No comments yet.", { exact: false })).toBeVisible();
  await expect(day.locator(".thread-spool-comment")).toHaveCount(0);
});

test("reset disconnects an unfinished delayed write", async ({ page }) => {
  await page.goto(storyUrl({ delayMs: 1000 }));
  const day = page.locator('[data-fixture="default"]');
  const form = day.getByRole("form", { name: "Comment form", exact: true });
  await form.getByRole("textbox", { name: "Comment text", exact: true }).fill("Old delayed write");
  await form.getByRole("button", { name: "Post", exact: true }).click();
  await day.getByRole("button", { name: "Reset data", exact: true }).click();
  await expect(form.getByRole("textbox", { name: "Comment text", exact: true })).toBeVisible();
  await expect(day.getByText("Old delayed write", { exact: true })).toHaveCount(0);
  await expect(form.getByRole("textbox", { name: "Comment text", exact: true })).toHaveValue("");
});
