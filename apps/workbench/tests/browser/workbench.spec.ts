import { expect, test } from "@playwright/test";
import { control, sidebarEntry } from "./stories.js";

// The counts and the "Readable" text belong to the generated dataset; the playground starts on
// the realistic one.
const playground = "/?path=/story/pages--playground&args=dataset:generated";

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
  await sidebarEntry(page, "pages--independent-instances").click();
  await expect(canvas.locator("[data-fixture]")).toHaveCount(2);
  await sidebarEntry(page, "pages--playground").click();
  await expect(input).toHaveValue("");
});

test("the Fixture panel arms a failure that the next post meets once", async ({ page }) => {
  await page.goto(playground);
  const canvas = page.frameLocator("#storybook-preview-iframe");
  await page.getByRole("tab", { name: "Fixture", exact: true }).click();
  await page.getByRole("button", { name: "Arm", exact: true }).click();
  await expect(page.getByText("Rate-limited", { exact: true }).last()).toBeVisible();
  const input = canvas.getByRole("textbox", { name: "Comment text", exact: true });
  await input.fill("Armed from the panel");
  await canvas.getByRole("button", { name: "Post", exact: true }).click();
  await expect(canvas.getByText("Too many requests", { exact: false })).toBeVisible();
  await canvas.getByRole("button", { name: "Post", exact: true }).click();
  await expect(canvas.getByText("Too many requests", { exact: false })).toHaveCount(0);
  await expect(canvas.getByText("Armed from the panel", { exact: true })).toBeVisible();
});

test("controlled form preserves input through controls and starts fresh after navigation", async ({
  page,
}) => {
  await page.goto("/?path=/story/components-forms-rootcommentformview--interactive");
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
  await sidebarEntry(page, "components-forms-rootcommentformview--with-header").click();
  await expect(canvas.getByText("Supplied header", { exact: true })).toBeVisible();
  await sidebarEntry(page, "components-forms-rootcommentformview--interactive").click();
  await expect(input).toHaveValue("");
});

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

test("re-entering a story runs its play function against a fresh runtime", async ({ page }) => {
  test.slow();
  const story = "pages-failures--submission-retry";
  const result = "Retry this draft";
  await page.goto(`/?path=/story/${story}`);
  await page.getByRole("tab", { name: /Interactions/ }).click();
  const canvas = page.frameLocator("#storybook-preview-iframe");
  const passed = page
    .getByRole("log")
    .filter({ hasText: "Component test completed successfully." });
  await expect(canvas.locator("p").filter({ hasText: result }).first()).toBeVisible({
    timeout: 15000,
  });
  await expect(passed).toHaveCount(1, { timeout: 15000 });
  await expect(page.getByText("Retry the preserved draft", { exact: true })).toBeVisible();
  await sidebarEntry(page, "pages--playground").click();
  // The playground starts on the realistic dataset, whose newest comment this is.
  await expect(
    canvas.getByText("Does the camera still catch anything after dark", { exact: false }),
  ).toBeVisible();
  await sidebarEntry(page, story).click();
  await expect(canvas.locator("p").filter({ hasText: result }).first()).toBeVisible({
    timeout: 15000,
  });
  await expect(page.getByText("Retry the preserved draft", { exact: true })).toBeVisible();
});
