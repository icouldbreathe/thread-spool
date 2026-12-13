import { expect, test, type Locator } from "@playwright/test";
import { consumerUrl } from "./consumer.js";

async function armFailure(instance: Locator, operation: "create" | "getRoots") {
  await instance.evaluate((element, operation) => {
    window.consumerVerification.failNext(element.getAttribute("data-fixture")!, operation);
  }, operation);
}

test("an edit reopened straight after saving stays open", async ({ page }) => {
  await page.clock.install({ time: new Date("2026-11-07T08:00:00Z") });
  await page.goto(consumerUrl({ rootCount: 1, replyCount: 0, nestedDepth: 0, delayMs: 0 }));
  const root = page.locator('[data-fixture="default"] li[data-depth="0"]').first();
  const edit = root.getByRole("button", { name: "Edit", exact: true });
  await expect(edit).toBeVisible();
  await page.clock.pauseAt(new Date("2026-11-07T09:00:00Z"));

  // Dispatch clicks so actionability waits do not advance the paused clock.
  await edit.dispatchEvent("click");
  await page.clock.runFor(350);
  const form = root.getByRole("form", { name: "Edit form" });
  const input = form.getByRole("textbox", { name: "Edit your comment" });
  await input.fill("Saved browser edit");
  await form.getByRole("button", { name: "Save", exact: true }).dispatchEvent("click");
  await page.clock.runFor(100);
  await expect(form).toHaveCount(0);

  await edit.dispatchEvent("click");
  await page.clock.runFor(50);
  await expect(input).toBeEnabled();
  await expect(input).toHaveValue("Saved browser edit");
  await input.fill("Fresh browser edit");
  // Nothing deferred from the finished save can reach the form opened after it.
  await page.clock.runFor(1500);
  await expect(input).toBeVisible();
  await expect(input).toBeEnabled();
  await expect(input).toHaveValue("Fresh browser edit");
});

test("reply threads can collapse and expand using the keyboard", async ({ page }) => {
  await page.goto(consumerUrl());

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

test("a comment body link keeps its focus outline clear of every clipping ancestor", async ({
  page,
}) => {
  await page.goto(consumerUrl({ rootCount: 1, replyCount: 0, nestedDepth: 0, delayMs: 0 }));
  const card = page.locator('[data-fixture="default"] li[data-depth="0"]').first();
  const link = card.locator(".thread-spool-prose").getByRole("link").first();
  await expect(link).toBeVisible();
  // A keyboard interaction first, so the programmatic focus carries the focus-visible ring.
  await page.keyboard.press("Tab");
  await link.focus();
  expect(await link.evaluate((node) => node.matches(":focus-visible"))).toBe(true);

  // A scroll container or clipped box cuts anything a descendant paints outside it, and a
  // focus ring is the visible casualty. No ancestor of the body may do that.
  const clipped = await link.evaluate((node) => {
    const style = getComputedStyle(node);
    const reach = (parseFloat(style.outlineWidth) || 0) + (parseFloat(style.outlineOffset) || 0);
    const rect = node.getBoundingClientRect();
    const ring = {
      left: rect.left - reach,
      right: rect.right + reach,
      top: rect.top - reach,
      bottom: rect.bottom + reach,
    };
    const cutBy: string[] = [];
    for (let parent = node.parentElement; parent; parent = parent.parentElement) {
      const parentStyle = getComputedStyle(parent);
      const clipsInline = parentStyle.overflowX !== "visible";
      const clipsBlock = parentStyle.overflowY !== "visible";
      if (!clipsInline && !clipsBlock) continue;
      // Overflow clips at the padding box.
      const box = parent.getBoundingClientRect();
      const left = box.left + parseFloat(parentStyle.borderLeftWidth);
      const right = box.right - parseFloat(parentStyle.borderRightWidth);
      const top = box.top + parseFloat(parentStyle.borderTopWidth);
      const bottom = box.bottom - parseFloat(parentStyle.borderBottomWidth);
      const outInline = ring.left < left - 0.5 || ring.right > right + 0.5;
      const outBlock = ring.top < top - 0.5 || ring.bottom > bottom + 0.5;
      if ((clipsInline && outInline) || (clipsBlock && outBlock)) {
        cutBy.push(`${parent.tagName.toLowerCase()}.${[...parent.classList].join(".")}`);
      }
    }
    return { reach, cutBy };
  });

  // A ring with no width would make the check vacuous.
  expect(clipped.reach).toBeGreaterThan(0);
  expect(clipped.cutBy).toEqual([]);
});

test("inline forms on different comments keep independent drafts", async ({ page }) => {
  await page.goto(consumerUrl({ rootCount: 2, replyCount: 0, nestedDepth: 0, delayMs: 0 }));
  const first = page.locator('[data-fixture="default"] li[data-depth="0"]').nth(0);
  const second = page.locator('[data-fixture="default"] li[data-depth="0"]').nth(1);
  const firstForm = first.getByRole("form", { name: "Reply form" });
  const secondForm = second.getByRole("form", { name: "Reply form" });
  await first.getByRole("button", { name: "Reply", exact: true }).click();
  await firstForm.getByRole("textbox", { name: "Reply", exact: true }).fill("First draft");
  await second.getByRole("button", { name: "Reply", exact: true }).click();
  await secondForm.getByRole("textbox", { name: "Reply", exact: true }).fill("Second draft");

  // Opening the second form left the first one open, with its own input.
  await expect(firstForm.getByRole("textbox", { name: "Reply", exact: true })).toHaveValue(
    "First draft",
  );

  await secondForm.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(secondForm).toHaveCount(0);
  await expect(firstForm.getByRole("textbox", { name: "Reply", exact: true })).toHaveValue(
    "First draft",
  );
  // Closing one card's form does not leave the other holding a stale draft.
  await second.getByRole("button", { name: "Reply", exact: true }).click();
  await expect(secondForm.getByRole("textbox", { name: "Reply", exact: true })).toHaveValue("");
});

test("closing an inline form returns focus to its trigger", async ({ page }) => {
  await page.goto(consumerUrl({ rootCount: 1, replyCount: 0, nestedDepth: 0, delayMs: 0 }));
  const card = page.locator('[data-fixture="default"] li[data-depth="0"]').first();
  const reply = card.getByRole("button", { name: "Reply", exact: true });
  await reply.focus();
  await page.keyboard.press("Enter");

  const input = card
    .getByRole("form", { name: "Reply form" })
    .getByRole("textbox", { name: "Reply", exact: true });
  // The caret arrives with the form, not after an animation.
  await expect(input).toBeFocused();

  await page.keyboard.press("Escape");
  await expect(card.getByRole("form", { name: "Reply form" })).toHaveCount(0);
  await expect(reply).toBeFocused();
});

test("public package supports replies, themes, narrow prose and mutation recovery", async ({
  page,
}, testInfo) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(consumerUrl({ width: "320" }, true));

  const day = page.locator('[data-fixture="default"]');
  const night = page.locator('[data-fixture="night"]');

  await expect(day.getByText("Readable", { exact: false }).first()).toBeVisible();
  await expect(night.getByText("Readable", { exact: false }).first()).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("themes.png"), fullPage: true });

  const textColour = (fixture: typeof day) =>
    fixture.locator(".thread-spool-root").evaluate((element) => getComputedStyle(element).color);
  expect(await textColour(day)).toBe("rgb(11, 13, 16)");
  expect(await textColour(night)).toBe("rgb(226, 232, 240)");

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
  const replyForm = day.getByRole("form", { name: "Reply form" });
  const replyInput = replyForm.getByRole("textbox", { name: "Reply", exact: true });
  await replyInput.fill("Browser reply through public adapter");
  await expect(replyInput).toHaveValue("Browser reply through public adapter");

  const replySubmit = replyForm.getByRole("button", { name: "Reply", exact: true });
  await expect(replySubmit).toBeEnabled();
  await replySubmit.click();
  await expect(replyForm).toHaveCount(0);
  // The posted reply shows after the three already shown, until they include it (ADR-0026).
  const shownReplies = day.locator('li[data-depth="0"]').first().locator('li[data-depth="1"]');
  await expect(shownReplies).toHaveCount(4);
  await expect(shownReplies.last()).toContainText("Browser reply through public adapter");

  await armFailure(day, "create");
  const form = day.getByRole("form", { name: "Comment form", exact: true });
  await form.getByRole("textbox", { name: "Comment text", exact: true }).fill("Recovery comment");
  await form.getByRole("button", { name: "Post", exact: true }).click();
  await expect(day.getByText(/Verification rejected this mutation/)).toBeVisible();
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

  await page.goto(consumerUrl());

  const day = page.locator('[data-fixture="default"]');
  await expect(
    day.getByText("Reply 1: open and collapsed branches align with avatars.", { exact: true }),
  ).toBeVisible();

  await armFailure(day, "getRoots");
  // Navigate to an uncached root page through the public UI.
  await day.getByRole("button", { name: "2", exact: true }).first().click();
  await expect(day.getByText("We couldn’t load comments. Please try again.")).toBeVisible();
  await expect(day.getByText(/Verification read failed/)).toHaveCount(0);
  expect(diagnostics.some((message) => message.includes("Verification read failed"))).toBe(true);

  await day.getByRole("button", { name: /Try again|Retry/i }).click();
  await expect(day.getByText("Verification root 4.", { exact: true })).toBeVisible();
});

test("loading, empty, viewer controls and reduced motion use the production stylesheet", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(consumerUrl({ delayMs: 1000 }));
  const day = page.locator('[data-fixture="default"]');
  await expect(day.getByText("Loading comments", { exact: true })).toBeVisible();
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
  // The resting composer shows the guest name once the writing line has focus.
  await day.getByRole("textbox", { name: "Comment text", exact: true }).focus();
  await expect(day.getByRole("textbox", { name: "Name", exact: true })).toBeVisible();
  await page.goto(consumerUrl({ viewer: "guest", allowAnonymous: false }));
  await expect(day.getByRole("button", { name: "Sign in", exact: true }).last()).toBeVisible();
  await page.goto(consumerUrl({ rootCount: 0 }));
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

  await page.goto(consumerUrl({}, true));

  const form = page
    .locator('[data-fixture="night"]')
    .getByRole("form", { name: "Comment form", exact: true });
  const input = form.getByRole("textbox", { name: "Comment text", exact: true });
  const name = form.getByRole("textbox", { name: "Name", exact: true });
  await expect(input).toHaveValue("");
  await input.focus();
  await expect(name).toHaveValue("");

  await input.fill("Temporary text");
  await name.fill("Temporary guest");
  await expect(input).toHaveValue("Temporary text");
  await expect(name).toHaveValue("Temporary guest");

  await page.reload();
  await expect(input).toHaveValue("");
  await input.focus();
  await expect(name).toHaveValue("");

  expect(await page.evaluate(() => localStorage.getItem("thread-spool:draft:night-fixture"))).toBe(
    saved,
  );
});

test("bounded previews reveal 3→8→13, expand explicitly and cap deep indentation", async ({
  page,
}) => {
  await page.goto(consumerUrl({ width: "320" }));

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
  await page.goto(consumerUrl({ includeRootTotal: false }));

  const day = page.locator('[data-fixture="default"]');
  await expect(day.getByText("Page 1", { exact: true }).first()).toBeVisible();
  await expect(day.getByRole("button", { name: "12", exact: true })).toHaveCount(0);

  await day.getByRole("button", { name: "Next page", exact: true }).first().click();
  await expect(day.getByText("Page 2", { exact: true }).first()).toBeVisible();
  await expect(
    day.getByRole("button", { name: "Previous page", exact: true }).first(),
  ).toBeEnabled();
});

test("zero preview and structural depth controls leave valid root-only discussions", async ({
  page,
}) => {
  await page.goto(
    consumerUrl({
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
