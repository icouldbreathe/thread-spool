import { expect, test, type Locator } from "@playwright/test";
import { control, storyUrl } from "./stories.js";

async function armFailure(fixture: Locator, target: string) {
  await fixture.getByLabel("Failure target", { exact: true }).selectOption(target);
  await fixture.getByRole("button", { name: "Arm failure", exact: true }).click();
}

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

test("reply threads can collapse and expand using the keyboard", async ({ page }) => {
  await page.goto(storyUrl());

  const day = page.locator('[data-fixture="default"]');
  const reply = day.getByText("Reply 1: open and collapsed branches align with avatars.", {
    exact: true,
  });

  await expect(reply).toBeVisible();

  const hide = day.getByRole("button", { name: "Hide 45 replies", exact: true });
  await hide.focus();
  await expect(hide).toBeFocused();
  await hide.press("Enter");
  const show = day.getByRole("button", { name: "View 45 replies", exact: true });
  await expect(show).toHaveAttribute("aria-expanded", "false");
  await expect(reply).toBeHidden();
  await show.press("Space");
  await expect(day.getByRole("button", { name: "Hide 45 replies", exact: true })).toHaveAttribute(
    "aria-expanded",
    "true",
  );
  await expect(reply).toBeVisible();
});

test("public package supports replies, themes, narrow prose and mutation recovery", async ({
  page,
}, testInfo) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(storyUrl({ width: "320" }, true));

  const day = page.locator('[data-fixture="default"]');
  const night = page.locator('[data-fixture="night"]');

  await expect(day.getByText("Readable", { exact: false }).first()).toBeVisible();
  await expect(night.getByText("Readable", { exact: false }).first()).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("themes.png"), fullPage: true });

  const background = (fixture: typeof day) =>
    fixture
      .locator(".thread-spool-root")
      .evaluate((element) =>
        getComputedStyle(element).getPropertyValue("--thread-spool-background").trim(),
      );
  expect(await background(day)).toMatch(/^#(?:fff|ffffff)$/);
  expect(await background(night)).toBe("#0b1220");

  for (const fixture of [day, night]) {
    expect(
      await fixture
        .locator(".thread-spool-root")
        .evaluate((element) => element.scrollWidth <= element.clientWidth + 1),
    ).toBe(true);
  }
  for (const fixture of [day, night]) {
    await expect(
      fixture.getByRole("button", { name: "Collapse comments", exact: true }),
    ).toHaveCount(0);
    await expect(fixture.getByRole("button", { name: "Expand comments", exact: true })).toHaveCount(
      0,
    );
    await expect(fixture.getByRole("textbox", { name: "Comment text", exact: true })).toBeVisible();
  }

  const replyToggle = day.getByRole("button", { name: /View 45 replies/ });
  if (await replyToggle.isVisible()) await replyToggle.click();

  await expect(
    day.getByText("Reply 1: open and collapsed branches align with avatars.", { exact: true }),
  ).toBeVisible();

  await day.getByRole("button", { name: "Reply", exact: true }).first().click();
  // Role queries wait until the animated form leaves its aria-hidden/inert state.
  const replyForm = day.getByRole("form", { name: "Reply form" });
  const replyInput = replyForm.getByRole("textbox", { name: "Reply", exact: true });
  await replyInput.fill("Browser reply through public adapter");
  await expect(replyInput).toHaveValue("Browser reply through public adapter");

  const replySubmit = replyForm.getByRole("button", { name: "Reply", exact: true });
  await expect(replySubmit).toBeEnabled();
  await replySubmit.click();
  await expect(replyForm.getByText("Posted!", { exact: true })).toBeVisible();
  // A canonical refresh may place the new reply inside the bounded preview.
  await expect(day.locator('li[data-depth="0"]').first().locator('li[data-depth="1"]')).toHaveCount(
    3,
  );

  await armFailure(day, "create");
  const form = day.getByRole("form", { name: "Comment form", exact: true });
  await form.getByRole("textbox", { name: "Comment text", exact: true }).fill("Recovery comment");
  await form.getByRole("button", { name: "Post", exact: true }).click();
  await expect(day.getByText(/Fixture rejected this mutation/)).toBeVisible();
  await expect(form.getByRole("textbox", { name: "Comment text", exact: true })).toHaveValue(
    "Recovery comment",
  );

  await form.getByRole("button", { name: "Post", exact: true }).click();
  await expect(day.getByText("Recovery comment", { exact: true })).toBeVisible();
  expect(errors).toEqual([]);
});

test("failed reads recover through retry", async ({ page }) => {
  const diagnostics: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") diagnostics.push(message.text());
  });

  await page.goto(storyUrl());

  const day = page.locator('[data-fixture="default"]');
  await expect(
    day.getByText("Reply 1: open and collapsed branches align with avatars.", { exact: true }),
  ).toBeVisible();

  await armFailure(day, "getRootComments");
  // Navigate to an uncached root page through the public UI.
  await day.getByRole("button", { name: "2", exact: true }).first().click();
  await expect(
    day.getByText("Something went wrong while loading comments. Please try again."),
  ).toBeVisible();
  await expect(day.getByText(/Fixture read failed/)).toHaveCount(0);
  expect(diagnostics.some((message) => message.includes("Fixture read failed"))).toBe(true);

  await day.getByRole("button", { name: /Try again|Retry/i }).click();
  await expect(
    day.getByText("Fixture comment 4. Test reply, edit, delete and pagination.", { exact: true }),
  ).toBeVisible();
});

test("loading, empty, viewer controls and reduced motion use the production stylesheet", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(storyUrl({ delayMs: 1000 }));
  const day = page.locator('[data-fixture="default"]');
  await expect(day.getByText("Loading comments..", { exact: true })).toBeVisible();
  const animations = await day
    .locator(".thread-spool-root")
    .evaluate((root) =>
      [root, ...root.querySelectorAll("*")].map(
        (element) => getComputedStyle(element).animationName,
      ),
    );
  expect(animations.every((name) => name === "none")).toBe(true);
  await expect(day.getByRole("textbox", { name: "Comment text", exact: true })).toBeVisible();
  await day.getByRole("button", { name: "Sign out", exact: true }).click();
  await expect(day.getByRole("textbox", { name: "Name", exact: true })).toBeVisible();
  await page.goto(storyUrl({ viewer: "guest", allowAnonymous: false }));
  await expect(day.getByRole("button", { name: "Sign in", exact: true }).last()).toBeVisible();
  await page.goto(storyUrl({ rootCount: 0 }));
  await expect(day.getByText("No comments yet.", { exact: false })).toBeVisible();
  await expect(day.locator(".thread-spool-comment")).toHaveCount(0);
});

test("unfinished input is not restored after reload", async ({ page }) => {
  const saved = JSON.stringify({ input: "Legacy text", displayName: "Legacy guest" });
  await page.addInitScript(
    ({ key, saved }) => {
      // Seed once: reseeding after reload could hide accidental writes/deletion.
      if (!sessionStorage.getItem("legacy-input-seeded")) {
        localStorage.setItem(key, saved);
        sessionStorage.setItem("legacy-input-seeded", "true");
      }
    },
    { key: "thread-spool:draft:night-fixture", saved },
  );

  await page.goto(storyUrl({}, true));

  const form = page
    .locator('[data-fixture="night"]')
    .getByRole("form", { name: "Comment form", exact: true });
  const input = form.getByRole("textbox", { name: "Comment text", exact: true });
  const name = form.getByRole("textbox", { name: "Name", exact: true });
  await expect(input).toHaveValue("");
  await expect(name).toHaveValue("");

  await input.fill("Temporary text");
  await name.fill("Temporary guest");
  await expect(input).toHaveValue("Temporary text");
  await expect(name).toHaveValue("Temporary guest");

  await page.reload();
  await expect(input).toHaveValue("");
  await expect(name).toHaveValue("");

  expect(await page.evaluate(() => localStorage.getItem("thread-spool:draft:night-fixture"))).toBe(
    saved,
  );
});

test("bounded previews reveal 3→8→13, expand explicitly and cap deep indentation", async ({
  page,
}) => {
  await page.goto(storyUrl({ width: "320" }));

  const day = page.locator('[data-fixture="default"]');
  const root = day.locator('li[data-depth="0"]').first();
  const replies = root.locator('li[data-depth="1"]');
  await expect(replies).toHaveCount(3);
  await expect(root.locator('li[data-depth="2"]')).toHaveCount(0);

  await root.getByRole("button", { name: "Load more replies", exact: true }).last().click();
  await expect(replies).toHaveCount(8);
  await root.getByRole("button", { name: "Load more replies", exact: true }).last().click();
  await expect(replies).toHaveCount(13);

  let parent = replies.first();
  for (let n = 1; n <= 5; n++) {
    await parent.getByRole("button", { name: "Load more replies", exact: true }).click();
    await expect(day.getByText(`Nested reply ${n}`, { exact: true })).toBeVisible();
    parent = root.locator(`li[data-depth="${n + 1}"]`);
  }

  const left = await root
    .locator('li[data-depth="3"] > .thread-spool-comment')
    .evaluate((element) => element.getBoundingClientRect().left);
  const deepLeft = await root
    .locator('li[data-depth="6"] > .thread-spool-comment')
    .evaluate((element) => element.getBoundingClientRect().left);
  expect(Math.abs(left - deepLeft)).toBeLessThanOrEqual(1);
  expect(
    await day
      .locator(".thread-spool-root")
      .evaluate((element) => element.scrollWidth <= element.clientWidth + 1),
  ).toBe(true);

  await expect(parent.getByRole("button", { name: "Reply", exact: true })).toBeEnabled();
});

test("supports unknown root totals using Previous/Next without numbered last-page controls", async ({
  page,
}) => {
  await page.goto(storyUrl({ includeRootTotal: false }));

  const day = page.locator('[data-fixture="default"]');
  await expect(day.getByText("Page 1", { exact: true })).toBeVisible();
  await expect(day.getByRole("button", { name: "12", exact: true })).toHaveCount(0);

  await day.getByRole("button", { name: "Next page", exact: true }).click();
  await expect(day.getByText("Page 2", { exact: true })).toBeVisible();
  await expect(day.getByRole("button", { name: "Previous page", exact: true })).toBeEnabled();
});

test("thread lines connect through reply controls and unfinished previews", async ({ page }) => {
  await page.goto(storyUrl());
  const root = page.locator('[data-fixture="default"] li[data-depth="0"]').first();
  const hide = root.getByRole("button", { name: /^(Hide|View) 45 replies$/ });
  const more = root.getByRole("button", { name: "Load more replies", exact: true }).last();
  const toggleLine = hide.locator("..").locator(":scope > svg");
  const moreLine = more.locator("..").locator(":scope > svg");
  await expect(toggleLine).toHaveCount(1);
  await expect(moreLine).toHaveCount(1);
  const parentLine = root.locator(":scope > .thread-spool-comment > svg");
  const replyLines = root.locator('li[data-depth="1"] > svg');
  const boxes = await Promise.all(
    [parentLine, toggleLine, replyLines.first(), replyLines.last(), moreLine].map((line) =>
      line.boundingBox(),
    ),
  );
  for (const box of boxes) expect(box).not.toBeNull();
  const [parent, toggle, first, last, load] = boxes.map((box) => box!);
  for (const box of [toggle, first, last, load])
    expect(Math.abs(box.x - parent.x)).toBeLessThanOrEqual(1);
  expect(parent.y + parent.height).toBeGreaterThanOrEqual(toggle.y - 1);
  expect(toggle.y + toggle.height).toBeGreaterThanOrEqual(first.y - 1);
  expect(last.y + last.height).toBeGreaterThanOrEqual(load.y - 1);
  await expect(toggleLine.locator("line")).toHaveCount(1);
  await hide.click();
  await expect(root.getByRole("button", { name: "View 45 replies", exact: true })).toBeVisible();
  await expect(toggleLine.locator("line")).toHaveCount(0);
});

test("zero preview and structural depth controls leave valid root-only discussions", async ({
  page,
}) => {
  await page.goto(
    storyUrl({
      rootCount: 1,
      replyCount: 0,
      nestedDepth: 0,
      replyPreviewSize: 0,
      maxReplyDepth: 0,
      maxIndentationDepth: 0,
    }),
  );
  await expect(page.getByText("Readable", { exact: false }).first()).toBeVisible();
  await expect(page.locator('li[data-depth="0"]')).toHaveCount(1);
  await expect(page.locator('li[data-depth="1"]')).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Reply", exact: true })).toHaveCount(0);
});
