import { expect, test } from "@playwright/test";
import { sidebarEntry } from "./stories.js";

for (const scenario of [
  {
    id: "submission-retry",
    step: "Retry the preserved draft",
    result: "Retry this draft",
  },
  { id: "comment-loading-retry", step: "Retry loading comments", result: "Readable" },
  {
    id: "reply-loading-retry",
    step: "Retry loading replies",
    result: "Reply 4: open and collapsed branches align with avatars.",
  },
  { id: "deletion-retry", step: "Retry from the confirmation", result: "No comments yet." },
]) {
  test(`${scenario.id} runs its play function and exposes interaction steps`, async ({ page }) => {
    test.slow();
    await page.goto(`/?path=/story/pages-failures--${scenario.id}`);
    await page.getByRole("tab", { name: /Interactions/ }).click();
    const canvas = page.frameLocator("#storybook-preview-iframe");
    await expect(canvas.locator("p").filter({ hasText: scenario.result }).first()).toBeVisible({
      timeout: 15000,
    });
    await expect(
      page.getByRole("log").filter({ hasText: "Component test completed successfully." }),
    ).toHaveCount(1, { timeout: 15000 });
    await expect(page.getByText(scenario.step, { exact: true })).toBeVisible({ timeout: 15000 });
    // Re-entering a story must rerun against a fresh runtime, not prior writes/cache.
    await sidebarEntry(page, "pages--playground").click();
    // The playground starts on the realistic dataset, whose newest comment this is.
    await expect(
      canvas.getByText("Does the camera still catch anything after dark", { exact: false }),
    ).toBeVisible();
    await sidebarEntry(page, `pages-failures--${scenario.id}`).click();
    await expect(canvas.locator("p").filter({ hasText: scenario.result }).first()).toBeVisible({
      timeout: 15000,
    });
    await expect(page.getByText(scenario.step, { exact: true })).toBeVisible({ timeout: 15000 });
  });
}
