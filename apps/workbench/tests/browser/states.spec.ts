import { expect, test } from "@playwright/test";

const errors = [
  ["loading-comments", "Something went wrong while loading comments. Please try again."],
  ["loading-replies", "Something went wrong while loading replies. Please try again."],
  ["submitting", "Check your input and try again."],
  ["editing", "You don’t have permission to do that."],
  ["deleting", "We couldn’t confirm that the request completed."],
  ["sign-in-required", "Please sign in to continue."],
  ["rate-limited-submission", "Too many requests. Please wait before trying again."],
  ["missing-comment", "The requested comment or discussion couldn’t be found."],
  ["custom-message", "Choose a different display name before posting."],
  [
    "unknown-error",
    "Something went wrong while posting. Check the discussion before trying again.",
  ],
];

test("viewer policy failure reports once for multiple cards and replays on reset", async ({
  page,
}) => {
  const diagnostics: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error" && message.text().startsWith("Failed to load viewer policy:")) {
      diagnostics.push(message.text());
    }
  });
  await page.goto("/iframe.html?id=discussion-errors--viewer-policy&viewMode=story");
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

for (const [id, message] of errors) {
  test(`error state ${id} remains available for manual inspection`, async ({ page }) => {
    await page.goto(`/iframe.html?id=discussion-errors--${id}&viewMode=story`);
    await expect(page.getByText(message, { exact: true })).toBeVisible({ timeout: 15000 });
    if (
      [
        "submitting",
        "sign-in-required",
        "rate-limited-submission",
        "custom-message",
        "unknown-error",
      ].includes(id)
    ) {
      const form = page.getByRole("form", { name: "Comment form", exact: true });
      await expect(form.getByRole("textbox", { name: "Comment text" })).toHaveValue(
        "Retry this draft",
      );
      // The state story ends at failure; a human can complete recovery themselves.
      await form.getByRole("button", { name: "Post", exact: true }).click();
      await expect(page.locator("p").filter({ hasText: "Retry this draft" })).toBeVisible();
      await expect(page.getByText(message, { exact: true })).toHaveCount(0);
    }
  });
}

test("discussion states expose empty, persistent loading and signed-out views", async ({
  page,
}) => {
  await page.goto("/iframe.html?id=discussion-states--empty&viewMode=story");
  await expect(page.getByText("No comments yet.", { exact: false })).toBeVisible();
  await page.goto("/iframe.html?id=discussion-states--loading&viewMode=story");
  await expect(page.locator('[role="status"][data-loading="true"]')).toBeVisible();
  await expect(page.locator(".thread-spool-comment")).toHaveCount(0);
  await page.getByRole("button", { name: "Reset data", exact: true }).click();
  await expect(page.locator('[role="status"][data-loading="true"]')).toBeVisible();
  await page.goto("/iframe.html?id=discussion-states--signed-out&viewMode=story");
  // The resting composer shows the guest name once the writing line has focus.
  await page.getByRole("textbox", { name: "Comment text", exact: true }).focus();
  await expect(page.getByRole("textbox", { name: "Name", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Edit", exact: true })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Delete", exact: true })).toHaveCount(0);
});

test("discussion states expose the crashed boundary", async ({ page }) => {
  const message = "Something went wrong while displaying the discussion.";
  await page.goto("/iframe.html?id=discussion-states--crashed&viewMode=story");
  await expect(page.getByText(message, { exact: true })).toBeVisible({ timeout: 15000 });
  await page.getByRole("button", { name: "Try again", exact: true }).click();
  await expect(page.getByText(message, { exact: true })).toBeVisible({ timeout: 15000 });
});
