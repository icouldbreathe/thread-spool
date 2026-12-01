import { test, expect } from "@playwright/test";

test("real Supabase session can create, reply and delete through the example integration", async ({
  page,
}) => {
  const email = process.env.SMOKE_USER_0_EMAIL;
  const password = process.env.SMOKE_USER_0_PASSWORD;

  if (!email || !password)
    throw new Error("Live browser test requires an isolated Supabase test identity");

  await page.goto("/");
  const login = page.getByRole("form", { name: "Sign in", exact: true });
  await login.getByLabel("Email").fill(email);
  await login.getByLabel("Password").fill(password);
  await login.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(login).toHaveCount(0);

  const content = `Browser Supabase ${Date.now()}`;
  const form = page.getByRole("form", { name: "Comment form", exact: true });
  await form.getByRole("textbox", { name: "Comment text", exact: true }).fill(content);
  await form.getByRole("button", { name: "Post", exact: true }).click();
  await expect(page.getByText(content, { exact: true })).toBeVisible();

  const root = page.locator('li[data-depth="0"]').filter({ hasText: content });
  await root.getByRole("button", { name: "Reply", exact: true }).first().click();

  const reply = page.getByRole("form", { name: "Reply form", exact: true });
  await reply.getByRole("textbox", { name: "Reply", exact: true }).fill("Browser nested reply");
  await reply.getByRole("button", { name: "Reply", exact: true }).click();
  await expect(root.getByText("Browser nested reply", { exact: true })).toBeVisible();

  await root.getByRole("button", { name: "Delete", exact: true }).first().click();
  await page
    .getByRole("form", { name: "Delete comment", exact: true })
    .getByRole("button", { name: "Delete", exact: true })
    .click();
  await expect(page.getByText(content, { exact: true })).toHaveCount(0);
  await expect(page.getByText("Browser nested reply", { exact: true })).toHaveCount(0);
});
