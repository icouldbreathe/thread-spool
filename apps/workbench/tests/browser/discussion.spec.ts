import { expect, test } from "@playwright/test";
import { control, storyUrl } from "./stories.js";

test("harness preserves live work and resets only the chosen instance", async ({ page }) => {
  test.slow();
  await page.goto("/?path=/story/workbench-discussion--independent-instances");
  const canvas = page.frameLocator("#storybook-preview-iframe");
  const day = canvas.locator('[data-fixture="default"]');
  const night = canvas.locator('[data-fixture="night"]');
  const form = day.getByRole("form", { name: "Comment form", exact: true });
  const input = form.getByRole("textbox", { name: "Comment text", exact: true });
  await input.fill("Persisted in this runtime");
  await form.getByRole("button", { name: "Post", exact: true }).click();
  await expect(day.getByText("Persisted in this runtime", { exact: true })).toBeVisible();
  await input.fill("Unfinished input");
  await page.getByRole("tab", { name: /Controls/ }).click();
  await control(page, "Theme").getByRole("combobox").selectOption("night");
  await day.getByRole("button", { name: "Sign out", exact: true }).click();
  await expect(input).toHaveValue("Unfinished input");
  await control(page, "Request delay (ms)").getByRole("spinbutton").fill("100");
  const otherInput = night.getByRole("textbox", { name: "Comment text", exact: true });
  await otherInput.fill("Other runtime input");
  await day.getByRole("button", { name: "Reset data", exact: true }).click();
  await expect(input).toHaveValue("");
  await expect(day.getByText("Persisted in this runtime", { exact: true })).toHaveCount(0);
  await expect(day.getByRole("textbox", { name: "Name", exact: true })).toBeVisible();
  await expect(control(page, "Theme").getByRole("combobox")).toHaveValue("night");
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

for (const limit of [0, 2]) {
  test(`next-reply limit ${limit} applies once to the selected instance`, async ({ page }) => {
    await page.goto(storyUrl({ replyPreviewSize: 1 }, true));
    const day = page.locator('[data-fixture="default"]');
    const night = page.locator('[data-fixture="night"]');
    const dayRoot = day.locator('li[data-depth="0"]').first();
    const nightRoot = night.locator('li[data-depth="0"]').first();
    const dayReplies = dayRoot.locator('li[data-depth="1"]');
    const nightReplies = nightRoot.locator('li[data-depth="1"]');
    await expect(dayReplies).toHaveCount(1);
    await expect(nightReplies).toHaveCount(3);
    const size = day.getByLabel("Next reply limit", { exact: true });
    await expect(size).toBeVisible();
    await size.selectOption(String(limit));
    await day.getByRole("button", { name: "Limit next reply", exact: true }).click();

    const nightMore = nightRoot
      .getByRole("button", { name: "Load more replies", exact: true })
      .last();
    await nightMore.click();
    await expect(nightReplies).toHaveCount(8);

    const more = dayRoot.getByRole("button", { name: "Load more replies", exact: true }).last();
    await more.click();
    await expect(more).toBeEnabled();
    await expect(dayReplies).toHaveCount(Math.max(1, limit));
    await more.click();
    await expect.poll(() => dayReplies.count()).toBeGreaterThan(4);
  });
}
