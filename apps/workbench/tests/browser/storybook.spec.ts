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
  await page.goto("/iframe.html?id=components-primitives-throbber--dots&viewMode=story");
  await expect(page.getByLabel("Loading", { exact: true })).toBeVisible();
});
