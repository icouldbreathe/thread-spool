import { expect, test } from "@playwright/test";

for (const scenario of [
  {
    id: "failed-submission-and-retry",
    step: "Retry the preserved draft",
    result: "Retry this draft",
  },
  { id: "failed-root-read-and-retry", step: "Retry loading comments", result: "Readable" },
  {
    id: "failed-reply-read-and-retry",
    step: "Retry loading replies",
    result: "Reply 4: open and collapsed branches align with avatars.",
  },
]) {
  test(`${scenario.id} runs its play function and exposes interaction steps`, async ({ page }) => {
    test.slow();
    await page.goto(`/?path=/story/workbench-discussion--${scenario.id}`);
    await page.getByRole("tab", { name: /Interactions/ }).click();
    const canvas = page.frameLocator("#storybook-preview-iframe");
    await expect(
      canvas.getByText(scenario.result, { exact: scenario.result !== "Readable" }).first(),
    ).toBeVisible({ timeout: 15000 });
    await expect(
      page.getByRole("log").filter({ hasText: "Component test completed successfully." }),
    ).toHaveCount(1, { timeout: 15000 });
    await expect(page.getByText(scenario.step, { exact: true })).toBeVisible({ timeout: 15000 });
    await expect(canvas.getByRole("button", { name: "Arm failure", exact: true })).toHaveCount(0);
    await expect(
      canvas.getByRole("button", { name: "Clear fixture journal", exact: true }),
    ).toHaveCount(0);
    // Re-entering a story must rerun against a fresh runtime, not prior writes/cache.
    await page.getByRole("link", { name: "Playground", exact: true }).click();
    await expect(
      canvas.getByText("Fixture comment 2. Test reply, edit, delete and pagination."),
    ).toBeVisible();
    await page.locator(`a[href="/?path=/story/workbench-discussion--${scenario.id}"]`).click();
    await expect(
      canvas.getByText(scenario.result, { exact: scenario.result !== "Readable" }).first(),
    ).toBeVisible({ timeout: 15000 });
    await expect(page.getByText(scenario.step, { exact: true })).toBeVisible({ timeout: 15000 });
  });
}
