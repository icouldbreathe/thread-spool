import { expect, test } from "@playwright/test";

test("viewer policy failure reports once for multiple cards and replays on reset", async ({
  page,
}) => {
  const diagnostics: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error" && message.text().startsWith("Failed to load viewer policy:")) {
      diagnostics.push(message.text());
    }
  });
  await page.goto("/iframe.html?id=discussion-failures--viewer-policy&viewMode=story");
  await expect(page.locator(".thread-spool-comment")).toHaveCount(3);
  await expect.poll(() => diagnostics.length).toBe(1);
  await expect(page.getByRole("button", { name: "Edit", exact: true })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Delete", exact: true })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Try again", exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Reset data", exact: true }).click();
  await expect(page.locator(".thread-spool-comment")).toHaveCount(3);
  await expect.poll(() => diagnostics.length).toBe(2);
  await expect(page.getByRole("button", { name: "Edit", exact: true })).toHaveCount(0);
});

test("loading comments failure remains available for manual inspection", async ({ page }) => {
  await page.goto("/iframe.html?id=discussion-failures--loading-comments&viewMode=story");
  await expect(
    page.getByText("We couldn’t load comments. Please try again.", { exact: true }),
  ).toBeVisible({
    timeout: 15000,
  });
});

test("discussion states expose empty and persistent loading views", async ({ page }) => {
  await page.goto("/iframe.html?id=discussion-states--empty&viewMode=story");
  await expect(page.getByText("No comments yet.", { exact: false })).toBeVisible();
  await page.goto("/iframe.html?id=discussion-states--loading&viewMode=story");
  await expect(page.locator('[role="status"][data-loading="true"]')).toBeVisible();
  await expect(page.locator(".thread-spool-comment")).toHaveCount(0);
  await page.getByRole("button", { name: "Reset data", exact: true }).click();
  await expect(page.locator('[role="status"][data-loading="true"]')).toBeVisible();
});

test("discussion states expose the crashed boundary", async ({ page }) => {
  const message = "We couldn’t display the discussion. Please try again.";
  await page.goto("/iframe.html?id=discussion-states--crashed&viewMode=story");
  await expect(page.getByText(message, { exact: true })).toBeVisible({ timeout: 15000 });
  await page.getByRole("button", { name: "Try again", exact: true }).click();
  await expect(page.getByText(message, { exact: true })).toBeVisible({ timeout: 15000 });
});
