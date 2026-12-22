import { expect, test, type Locator } from "@playwright/test";
import { consumerUrl } from "./consumer.js";

async function failNextPost(instance: Locator) {
  await instance.evaluate((element) => {
    window.consumerVerification.failNext(element.getAttribute("data-fixture")!, "create");
  });
}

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

  const reply = day.getByText("Reply 1: open and collapsed branches align with avatars.", {
    exact: true,
  });
  await expect(reply).toBeVisible();
  await day.getByRole("button", { name: "Hide 45 replies", exact: true }).press("Enter");
  await expect(reply).toBeHidden();
  await day.getByRole("button", { name: "View 45 replies", exact: true }).press("Space");
  await expect(reply).toBeVisible();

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

  await failNextPost(day);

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

test("nothing is animated under reduced motion while comments load", async ({ page }) => {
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
});

test("deep replies stop at the indentation limit and fit a narrow page", async ({ page }) => {
  await page.goto(consumerUrl({ width: "320" }));

  const day = page.locator('[data-fixture="default"]');
  const root = day.locator('li[data-depth="0"]').first();
  const replies = root.locator('li[data-depth="1"]');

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
});
