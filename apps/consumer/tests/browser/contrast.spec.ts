import { readFileSync } from "node:fs";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { consumerUrl } from "./consumer.js";

/**
 * Contrast targets of the default palette and the published example palettes, read
 * from rendered elements of the built stylesheet. Placeholder and disabled text are
 * exempt.
 */

const textTarget = 4.5;
const edgeTarget = 3;

/** Contrast of one computed colour against everything painted behind it. */
async function ratio(target: Locator, property = "color") {
  await expect(target).toBeVisible();
  return target.evaluate((element, property) => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 1;

    const context = canvas.getContext("2d", { willReadFrequently: true })!;
    const paint = (colour: string) => {
      context.fillStyle = colour;
      context.fillRect(0, 0, 1, 1);
      return [...context.getImageData(0, 0, 1, 1).data].slice(0, 3);
    };

    const luminance = (colour: number[]) =>
      colour
        .map((value) => value / 255)
        .map((value) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4))
        .reduce((sum, value, index) => sum + value * [0.2126, 0.7152, 0.0722][index], 0);

    // Text sits on its own background; an edge is seen against what surrounds it.
    const backgrounds: string[] = [];
    let node = property === "color" ? element : element.parentElement;
    for (; node; node = node.parentElement) {
      backgrounds.unshift(getComputedStyle(node).backgroundColor);
    }

    let behind = paint("#ffffff");
    for (const colour of backgrounds) behind = paint(colour);

    const front = paint(getComputedStyle(element).getPropertyValue(property));
    const [low, high] = [luminance(behind), luminance(front)].sort((a, b) => a - b);

    return (high + 0.05) / (low + 0.05);
  }, property);
}

/**
 * Playwright's Firefox does not restyle an open page when only the contrast changes, so a
 * check would measure the old colours. It does when the colour scheme changes, so that is
 * switched and set back.
 */
async function setContrast(page: Page, contrast: "more" | "no-preference") {
  const scheme = await page.evaluate(() => {
    if (!document.getElementById("contrast-check")) {
      const style = document.createElement("style");
      style.id = "contrast-check";
      style.textContent = "@media (prefers-contrast: more) { :root { --contrast-check: more } }";
      document.head.append(style);
    }
    return matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  });

  await page.emulateMedia({ contrast, colorScheme: scheme === "dark" ? "light" : "dark" });
  await page.emulateMedia({ contrast, colorScheme: scheme });

  const applied = await page.evaluate(() =>
    getComputedStyle(document.documentElement).getPropertyValue("--contrast-check"),
  );
  expect(applied).toBe(contrast === "more" ? "more" : "");
}

async function expectText(page: Page, name: string, target: Locator, more: boolean) {
  // A pointer left over a control would measure its hover colour.
  await page.mouse.move(0, 0);

  const standard = await ratio(target);
  expect.soft(standard, name).toBeGreaterThanOrEqual(textTarget);

  if (!more) return;

  await setContrast(page, "more");
  expect
    .soft(await ratio(target), `${name}, more contrast`)
    .toBeGreaterThanOrEqual(Math.max(textTarget, standard - 0.01));

  await setContrast(page, "no-preference");
}

async function expectEdge(page: Page, name: string, target: Locator, property: string) {
  await setContrast(page, "more");
  expect
    .soft(await ratio(target, property), `${name}, more contrast`)
    .toBeGreaterThanOrEqual(edgeTarget);
  await setContrast(page, "no-preference");
}

async function checkDiscussion(page: Page, discussion: Locator, more: boolean) {
  const text = (name: string, target: Locator) => expectText(page, name, target, more);
  const card = discussion.locator('li[data-depth="0"]').first();
  const composer = discussion.getByRole("form", { name: "Comment form", exact: true });

  await text("comment text", discussion.locator(".thread-spool-prose p").first());
  await text("link", discussion.locator(".thread-spool-prose a").first());
  await text("code", discussion.locator(".thread-spool-prose code").first());

  await text(
    "grey comment action",
    card.getByRole("button", { name: "Reply", exact: true }).first(),
  );

  // The select is unseen; the order the reader sees is a label beside its icon.
  await text(
    "sort control",
    discussion.locator('span[aria-hidden="true"]', { hasText: /^Newest$/ }).first(),
  );

  await text("current page", discussion.locator('[aria-current="page"]').first());

  // A new comment's highlight fades, so its full colour is painted behind a card instead.
  const comment = discussion.locator(".thread-spool-comment").first();
  const highlight = await page.addStyleTag({
    content: ".thread-spool-comment { background: var(--_thread-spool-highlight) }",
  });
  await expect(comment).not.toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await text("comment text on the highlight", comment.locator(".thread-spool-prose p").first());
  await text("link on the highlight", comment.locator(".thread-spool-prose a").first());
  await text(
    "grey comment action on the highlight",
    comment.getByRole("button", { name: "Reply", exact: true }),
  );
  await highlight.evaluate((style) => (style as HTMLElement).remove());

  await text(
    "sign-out in the session strip",
    discussion.getByRole("button", { name: "Sign out", exact: true }),
  );

  if (more) {
    await expectEdge(page, "composer edge", composer.locator(".."), "outline-color");
  }

  await card.getByRole("button", { name: "Reply", exact: true }).first().click();

  const reply = card.getByRole("form", { name: "Reply form" });
  const input = reply.getByRole("textbox", { name: "Reply", exact: true });

  await input.fill("Readable reply");
  await text("typed text", input);
  await text("cancel", reply.getByRole("button", { name: "Cancel", exact: true }));
  await text("commit button", reply.getByRole("button", { name: "Reply", exact: true }));
  await discussion.evaluate((element) => {
    window.consumerVerification.failNext(element.getAttribute("data-fixture")!, "create");
  });
  await reply.getByRole("button", { name: "Reply", exact: true }).click();
  await text("error in a form", reply.getByText(/Verification rejected this mutation/));

  if (more) {
    // Focus inside the form would measure its focused edge.
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await expectEdge(page, "inline form edge", reply, "border-top-color");
  }

  await reply.getByRole("button", { name: "Cancel", exact: true }).click();

  await card.getByRole("button", { name: "Delete", exact: true }).first().click();

  const remove = card.getByRole("form", { name: "Delete comment" });
  await text("delete question", remove.getByText("Delete this comment?"));
  await text("delete button", remove.getByRole("button", { name: "Delete", exact: true }));
  await remove.getByRole("button", { name: "Cancel", exact: true }).click();

  await discussion.getByRole("button", { name: "Sign out", exact: true }).click();
  await text("guest note", discussion.getByText("Commenting as a guest"));

  await text(
    "sign-in link",
    discussion.getByRole("button", { name: "Sign in", exact: true }).first(),
  );
}

const url = consumerUrl({ rootCount: 3, replyCount: 1, nestedDepth: 0, delayMs: 0 });

const schemes = [
  { name: "light", declared: "", system: "light", page: "#ffffff" },
  { name: "dark", declared: "dark", system: "light", page: "#222222" },
  {
    name: "light dark on a light system",
    declared: "light dark",
    system: "light",
    page: "#ffffff",
  },
  { name: "light dark on a dark system", declared: "light dark", system: "dark", page: "#222222" },
] as const;

for (const scheme of schemes) {
  test(`default palette meets its contrast targets: ${scheme.name}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme.system, reducedMotion: "reduce" });
    await page.goto(url);
    await page.addStyleTag({
      content: `:root { color-scheme: ${scheme.declared || "normal"} } body { background: ${scheme.page} }`,
    });
    await checkDiscussion(page, page.locator('[data-fixture="default"]'), true);
  });
}

test("a host's grey text colour is used as given, also under more contrast", async ({ page }) => {
  await page.goto(url);
  await page.addStyleTag({ content: ".thread-spool-root { --thread-spool-secondary: #123456 }" });

  const action = page
    .locator('[data-fixture="default"] li[data-depth="0"]')
    .first()
    .getByRole("button", { name: "Reply", exact: true })
    .first();

  await page.mouse.move(0, 0);
  await expect(action).toHaveCSS("color", "rgb(18, 52, 86)");

  await setContrast(page, "more");
  await expect(action).toHaveCSS("color", "rgb(18, 52, 86)");
});

// A host's palette is the host's to check; this guards what the library derives from one.
test("a dark four-colour palette keeps its text readable", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(consumerUrl({ rootCount: 3, replyCount: 1, nestedDepth: 0, delayMs: 0 }, true));
  const night = page.locator('[data-fixture="night"]');
  await night.getByRole("button", { name: "Sign in", exact: true }).first().click();
  await checkDiscussion(page, night, false);
});

// The snippets hosts copy are checked as published, one stylesheet block each.
const published = readFileSync(
  new URL("../../../site/src/content/docs/styling/palettes.md", import.meta.url),
  "utf8",
);

const palettes = [
  ...published.matchAll(/^## (.+)\n(?:(?!## |```).*\n)*```css\n([\s\S]*?)\n```$/gm),
].map(([, name, css]) => ({
  name,
  css,
  background: /--thread-spool-background: ([^;]+);/.exec(css)![1],
  // A palette with both sides follows the page's scheme. The others are dark only.
  schemes: css.includes("light-dark(") ? ["light", "dark"] : ["dark"],
}));

test("every published palette is checked", () => {
  expect(palettes).toHaveLength(published.split("```css").length - 1);
  expect(palettes.length).toBeGreaterThan(0);
});

for (const palette of palettes) {
  for (const scheme of palette.schemes) {
    test(`published palette keeps its text readable: ${palette.name}, ${scheme}`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto(url);
      // The discussion does not paint the page; the host gives it the palette's colour.
      await page.addStyleTag({
        content: `${palette.css} :root { color-scheme: ${scheme} } body { background: ${palette.background} }`,
      });
      await checkDiscussion(page, page.locator('[data-fixture="default"]'), false);
    });
  }
}
