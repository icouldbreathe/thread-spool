import { expect, test } from "@playwright/test";

const playground = "/?path=/story/discussion--playground";

test("Storybook exposes grouped controls and updates the actual discussion", async ({ page }) => {
  await page.goto(playground);
  const frame = page.locator("#storybook-preview-iframe");
  await expect(frame).toHaveCount(1);
  const canvas = page.frameLocator("#storybook-preview-iframe");
  await expect(canvas.getByText("Readable", { exact: false }).first()).toBeVisible();
  await page.getByRole("tab", { name: /Controls/ }).click();
  const roots = page.getByRole("row").filter({ hasText: "Root comments" });
  await roots.getByRole("spinbutton").fill("0");
  await roots.getByRole("spinbutton").press("Tab");
  await expect(canvas.getByText("No comments yet.", { exact: false })).toBeVisible();
  await expect(canvas.locator(".thread-spool-comment")).toHaveCount(0);
});

test("Storybook viewer controls follow sign-out and Actions receive adapter events", async ({
  page,
}) => {
  await page.goto(playground);
  const canvas = page.frameLocator("#storybook-preview-iframe");
  await canvas.getByRole("button", { name: "Sign out", exact: true }).click();
  await canvas.getByRole("textbox", { name: "Comment text", exact: true }).focus();
  await expect(canvas.getByRole("textbox", { name: "Name", exact: true })).toBeVisible();
  await page.getByRole("tab", { name: /Controls/ }).click();
  const viewer = page.getByRole("row").filter({ hasText: /^Viewer/ });
  await expect(viewer.getByRole("combobox")).toHaveValue("guest");
  await page.getByRole("tab", { name: /Actions/ }).click();
  await expect(page.getByText("fixture request", { exact: true }).first()).toBeVisible();
});

test("navigating between stories starts a fresh local discussion", async ({ page }) => {
  await page.goto(playground);
  const canvas = page.frameLocator("#storybook-preview-iframe");
  const input = canvas.getByRole("textbox", { name: "Comment text", exact: true });
  await input.fill("Do not carry this into another story");
  await page.getByRole("link", { name: "Independent instances", exact: true }).click();
  await expect(canvas.locator("[data-fixture]")).toHaveCount(2);
  await page.getByRole("link", { name: "Playground", exact: true }).click();
  await expect(input).toHaveValue("");
});

test("internal component stories render library source", async ({ page }) => {
  await page.goto(
    "/iframe.html?id=components-primitives-loadingindicator--thread-arc&viewMode=story",
  );
  await expect(page.locator('[class*="loadingIndicator"]')).toBeVisible();
});

test("controlled form preserves input through controls and starts fresh after navigation", async ({
  page,
}) => {
  await page.goto("/?path=/story/components-forms-composerform--interactive");
  const canvas = page.frameLocator("#storybook-preview-iframe");
  const input = canvas.getByRole("textbox", { name: "Comment text", exact: true });
  await input.fill("Keep this while changing controls");
  await page.getByRole("tab", { name: /Controls/ }).click();
  const limit = page
    .getByRole("row")
    .filter({ has: page.getByText("maxCommentLength", { exact: true }) });
  await limit.getByRole("spinbutton").fill("20");
  await limit.getByRole("spinbutton").press("Tab");
  // A draft over the new limit is kept and marked, never cut.
  await expect(input).toHaveAttribute("aria-invalid", "true");
  await expect(input).toHaveValue("Keep this while changing controls");
  await page.getByRole("link", { name: "Form with header", exact: true }).click();
  await expect(canvas.getByText("Supplied header", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Interactive form", exact: true }).click();
  await expect(input).toHaveValue("");
});

test("connected forms and cards expose real fixture failures and completion", async ({ page }) => {
  await page.goto("/iframe.html?id=components-forms-connected-forms--reply-error&viewMode=story");
  await expect(page.getByRole("alert")).toContainText("Check your input");
  await expect(page.getByRole("textbox", { name: "Reply", exact: true })).toHaveValue(
    "Retained reply",
  );
  await page.goto(
    "/iframe.html?id=components-forms-connected-forms--edit-completion&viewMode=story",
  );
  await expect(page.getByRole("button", { name: "Open edit form", exact: true })).toBeVisible();
  await page.goto("/iframe.html?id=components-comments-commentcard--delete-failure&viewMode=story");
  await expect(page.getByRole("alert")).toContainText("You don’t have permission");
});

test("connected card fixture shows an empty state after deleting its last comment", async ({
  page,
}) => {
  await page.goto("/iframe.html?id=components-comments-commentcard--ordinary&viewMode=story");
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await page
    .getByRole("form", { name: "Delete comment", exact: true })
    .getByRole("button", { name: "Delete", exact: true })
    .click();
  await expect(page.getByText("No comments in fixture.", { exact: true })).toBeVisible();
  await expect(page.getByText("Loading fixture…", { exact: true })).toHaveCount(0);
});

test("isolated auth controls respond to host session updates", async ({ page }) => {
  await page.goto("/iframe.html?id=components-session-sessioncontrols--guest&viewMode=story");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.getByText("Alice", { exact: true })).toBeVisible();
  await expect(page.getByRole("form")).toHaveCount(0);
  await page.getByRole("button", { name: "Sign out", exact: true }).click();
  await expect(page.getByRole("button", { name: "Sign in", exact: true })).toBeVisible();
});

test("connected fixture reports failed reads and collapsed replies expose their state", async ({
  page,
}) => {
  await page.goto("/iframe.html?id=components-forms-connected-forms--read-failure&viewMode=story");
  await expect(page.getByRole("alert")).toContainText("You don’t have permission");
  await expect(page.getByText("Loading fixture…", { exact: true })).toHaveCount(0);
  await page.goto("/iframe.html?id=discussion-states--collapsed-replies&viewMode=story");
  await expect(page.getByRole("button", { name: "View 8 replies", exact: true })).toHaveAttribute(
    "aria-expanded",
    "false",
  );
});
