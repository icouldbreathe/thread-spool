import { expect, test, type Page } from "@playwright/test";
import { consumerUrl } from "./consumer.js";

/**
 * Strokes are pseudo-elements, so they are read from computed boxes and compared
 * with the grid edges they must meet; corridors are real elements.
 */

const fixture = '[data-fixture="default"]';

type Rect = {
  left: number;
  top: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
};

interface PseudoBox {
  content: string;
  left: number;
  width: number;
  height: number;
}

interface LineHit {
  rect: Rect;
  visible: boolean;
}

interface LineRow {
  kind: "toggle" | "more" | "reply";
  rect: Rect;
  before: PseudoBox;
  after: PseudoBox;
  avatar: Rect | null;
  hits: LineHit[];
}

interface LineNode {
  id: string;
  card: Rect;
  avatar: Rect;
  cardStem: PseudoBox;
  list: { expanded: boolean; lines: boolean } | null;
  rows: LineRow[];
  lineHalf?: number;
}

async function lineGeometry(page: Page): Promise<LineNode[]> {
  return page.evaluate((selector) => {
    const scope = document.querySelector(selector)!;
    const lineHalf =
      Number.parseFloat(
        getComputedStyle(
          document.querySelector<HTMLElement>(".thread-spool-root")!,
        ).getPropertyValue("--_thread-spool-line-half"),
      ) || 1;
    const result: LineNode[] = [];
    for (const node of scope.querySelectorAll<HTMLElement>("[data-thread-node]")) {
      const id = node.dataset.threadNode!;
      const card = node.querySelector<HTMLElement>(":scope > .thread-spool-comment")!;
      const avatar = card.querySelector<HTMLElement>(".thread-spool-avatar")!;
      // Both handles are accessibility state, so neither is a test-only hook.
      const body = node.querySelector<HTMLElement>(":scope > * > [aria-busy]");
      const list = body?.parentElement ?? null;
      const cardStyle = getComputedStyle(card, "::before");
      const entry: LineNode = {
        id,
        card: card.getBoundingClientRect().toJSON() as Rect,
        avatar: avatar.getBoundingClientRect().toJSON() as Rect,
        cardStem: {
          content: cardStyle.content,
          left: Number.parseFloat(cardStyle.insetInlineStart),
          // A border, so its painted width is the border's.
          width: Number.parseFloat(cardStyle.borderInlineStartWidth),
          height: Number.parseFloat(cardStyle.blockSize),
        },
        list: null,
        rows: [],
      };
      if (list) {
        entry.list = {
          expanded: !body!.hidden,
          lines: list.hasAttribute("data-thread-lines"),
        };
        const rows = [
          ...list.querySelectorAll<HTMLElement>(
            ":scope > [data-thread-control], :scope > [aria-busy] > [data-thread-control], :scope > [aria-busy] > ul > [data-thread-node]",
          ),
        ];
        for (const row of rows) {
          const before = getComputedStyle(row, "::before");
          const after = getComputedStyle(row, "::after");
          const rowAvatar = row.querySelector<HTMLElement>(
            ":scope > .thread-spool-comment .thread-spool-avatar",
          );
          entry.rows.push({
            kind: row.hasAttribute("data-thread-control")
              ? (row.dataset.threadControl as "toggle" | "more")
              : "reply",
            rect: row.getBoundingClientRect().toJSON() as Rect,
            before: {
              content: before.content,
              left: Number.parseFloat(before.insetInlineStart),
              // The stem is a border, so its painted width is the border's.
              width: Number.parseFloat(before.borderInlineStartWidth),
              height: Number.parseFloat(before.blockSize),
            },
            after: {
              content: after.content,
              left: Number.parseFloat(after.insetInlineStart),
              width: Number.parseFloat(after.inlineSize),
              height: Number.parseFloat(after.blockSize),
            },
            avatar: rowAvatar ? (rowAvatar.getBoundingClientRect().toJSON() as Rect) : null,
            hits: [...row.querySelectorAll<HTMLElement>(":scope > [data-thread-line-hit]")].map(
              (hit) => ({
                rect: hit.getBoundingClientRect().toJSON() as Rect,
                visible: getComputedStyle(hit).display !== "none",
              }),
            ),
          });
        }
      }
      // The half-width used to turn a border box back into its centre line.
      entry.lineHalf = lineHalf;
      result.push(entry);
    }
    return result;
  }, fixture);
}

/** The fixture's inline direction. */
async function pageDirection(page: Page) {
  return page.evaluate(
    () => getComputedStyle(document.querySelector(".thread-spool-root")!).direction,
  );
}

/** Branch target in viewport coordinates, from the elbow's border box. */
function branchTarget(row: LineRow, direction: string) {
  return direction === "rtl"
    ? row.rect.right - row.after.left - row.after.width
    : row.rect.left + row.after.left + row.after.width;
}

/** Branch centre line in viewport coordinates. */
function branchY(row: LineRow, lineHalf: number) {
  return row.rect.top + row.after.height - lineHalf;
}

const byId = (nodes: LineNode[], id: string) => nodes.find((node) => node.id === id)!;
const rowOf = (node: LineNode, kind: LineRow["kind"]) =>
  node.rows.filter((row) => row.kind === kind);

test("every branch meets its anchor and the stem closes the drawing", async ({ page }) => {
  await page.goto(
    consumerUrl({ rootCount: 2, replyCount: 4, nestedDepth: 2, replyPreviewSize: 4, delayMs: 0 }),
  );
  await expect(page.locator(`${fixture} [data-thread-lines]`).first()).toBeVisible();
  const nodes = await lineGeometry(page);
  const direction = await pageDirection(page);
  const root = byId(nodes, "root-1");

  expect(root.list?.lines).toBe(true);
  // The card segment starts at the avatar bottom and runs to the card bottom.
  expect(root.cardStem.content).not.toBe("none");
  expect(Math.abs(root.cardStem.height - (root.card.height - root.avatar.height))).toBeLessThan(
    0.6,
  );
  expect(root.cardStem.width).toBe(2);

  for (const node of nodes) {
    const lineHalf = node.lineHalf ?? 1;
    const visibleRows = node.rows.filter((row) => row.after.content !== "none");
    // Only a list that is drawn has elbows; capped or leaf lists have none.
    if (!node.list?.lines) {
      expect(visibleRows).toHaveLength(0);
      expect(node.cardStem.content).toBe("none");
      continue;
    }
    const last = visibleRows.at(-1);
    for (const row of visibleRows) {
      const isReply = row.kind === "reply";
      const target = branchTarget(row, direction);
      // The branch ends at the gutter's edge: half an avatar past the stem.
      const gutterEdge =
        direction === "rtl"
          ? row.rect.right - node.avatar.width
          : row.rect.left + node.avatar.width;
      expect(Math.abs(target - gutterEdge)).toBeLessThan(0.6);
      // Which leaves one avatar-gap before the content it connects to.
      if (isReply && row.avatar) {
        const childEdge = direction === "rtl" ? row.avatar.right : row.avatar.left;
        const gap = direction === "rtl" ? target - childEdge : childEdge - target;
        expect(Math.abs(gap - 8)).toBeLessThan(0.6);
      }
      // The branch runs at the reply avatar's centre, or the control row's centre.
      const expectedY = isReply
        ? row.avatar!.top + row.avatar!.height / 2
        : row.rect.top + row.rect.height / 2;
      expect(Math.abs(branchY(row, lineHalf) - expectedY)).toBeLessThan(0.6);
      // Only the last endpoint omits its stem; otherwise it would poke out.
      if (row === last) {
        expect(row.before.content).toBe("none");
      } else {
        expect(row.before.content).not.toBe("none");
        expect(Math.abs(row.before.height - row.rect.height)).toBeLessThan(0.6);
      }
      // The stem and the elbow's straight edge share one inline position.
      expect(Math.abs(row.before.left - row.after.left)).toBeLessThan(0.01);
      expect(row.before.width).toBe(2);
    }
    // The load-more row always closes the drawing.
    const more = rowOf(node, "more");
    if (more.length > 0 && node.list.expanded) {
      expect(more[0].before.content).toBe("none");
    }
  }
});

test("the corridor is the gutter, cut where the drawing ends", async ({ page }) => {
  await page.goto(
    consumerUrl({ rootCount: 1, replyCount: 4, nestedDepth: 2, replyPreviewSize: 4, delayMs: 0 }),
  );
  await expect(page.locator(`${fixture} [data-thread-lines]`).first()).toBeVisible();
  const nodes = await lineGeometry(page);
  const direction = await pageDirection(page);
  // Gutter width, widened to a pointer target when the avatar is smaller.
  const minimum = 24;

  for (const node of nodes) {
    const gutter = node.avatar.width;
    const width = Math.max(gutter, minimum);
    for (const row of node.rows) {
      // Only a drawing list publishes corridors; a capped or leaf list has none.
      if (!node.list?.lines) {
        expect(row.hits).toHaveLength(0);
        continue;
      }
      // One corridor per row: the whole gutter, not a box around the stroke.
      expect(row.hits).toHaveLength(1);
      const [hit] = row.hits;
      expect(hit.visible).toBe(true);
      expect(hit.rect.width).toBeCloseTo(width, 0);
      expect(Math.abs(hit.rect.top - row.rect.top)).toBeLessThan(0.7);

      // It starts at the row's start and ends exactly at the branch's target.
      const near = direction === "rtl" ? hit.rect.right : hit.rect.left;
      const far = direction === "rtl" ? hit.rect.left : hit.rect.right;
      const rowStart = direction === "rtl" ? row.rect.right : row.rect.left;
      expect(Math.abs(near - rowStart)).toBeLessThan(0.7);
      expect(Math.abs(far - branchTarget(row, direction))).toBeLessThan(0.7);

      // Full height, unless the row ends the drawing: then it stops at the branch.
      const endsDrawing = row.before.content === "none";
      const expectedBottom = endsDrawing ? row.rect.top + row.after.height : row.rect.bottom;
      expect(Math.abs(hit.rect.bottom - expectedBottom)).toBeLessThan(0.7);
      if (!endsDrawing && row.after.content !== "none") {
        // A full-height corridor covers the branch it draws into.
        const branchTop = branchY(row, node.lineHalf ?? 1);
        expect(branchTop).toBeGreaterThan(hit.rect.top);
        expect(branchTop).toBeLessThan(hit.rect.bottom);
      }
    }
  }
});

test("an expanded toggle is intermediate; a collapsed toggle owns the elbow", async ({ page }) => {
  await page.goto(consumerUrl({ rootCount: 1, replyCount: 4, replyPreviewSize: 4, delayMs: 0 }));
  const rootNode = `${fixture} [data-thread-node="root-1"]`;
  await expect(page.locator(`${rootNode} [data-thread-lines]`).first()).toBeVisible();

  const readToggle = () =>
    page.evaluate((selector) => {
      const body = document.querySelector<HTMLElement>(`${selector} > * > [aria-busy]`)!;
      const list = body.parentElement!;
      const toggle = list.querySelector<HTMLElement>(':scope > [data-thread-control="toggle"]')!;
      const button = toggle.querySelector<HTMLElement>("button[aria-expanded]")!;
      const before = getComputedStyle(toggle, "::before");
      const after = getComputedStyle(toggle, "::after");
      return {
        expanded: button.getAttribute("aria-expanded"),
        before: before.content,
        beforeHeight: Number.parseFloat(before.blockSize),
        after: after.content,
        bodyHidden: body.hidden,
      };
    }, rootNode);

  const expanded = await readToggle();
  expect(expanded.expanded).toBe("true");
  expect(expanded.before).not.toBe("none");
  expect(expanded.after).toBe("none");

  await page.locator(`${rootNode} button[aria-expanded]`).click();
  await expect.poll(async () => (await readToggle()).expanded).toBe("false");
  const collapsed = await readToggle();
  expect(collapsed.bodyHidden).toBe(true);
  expect(collapsed.before).toBe("none");
  expect(collapsed.after).not.toBe("none");
});

test("one action per line: the list and card corridors toggle the same list", async ({ page }) => {
  await page.goto(consumerUrl({ rootCount: 1, replyCount: 4, replyPreviewSize: 4, delayMs: 0 }));
  const rootNode = `${fixture} [data-thread-node="root-1"]`;
  await expect(page.locator(`${rootNode} [data-thread-lines]`).first()).toBeVisible();

  // Collapsed is visible state: the body is hidden, and the toggle reports it.
  const state = () =>
    page.evaluate(
      (selector) =>
        document
          .querySelector<HTMLElement>(`${selector}`)!
          .querySelector<HTMLElement>(":scope > * > [aria-busy]")!.hidden,
      rootNode,
    );
  const point = async (which: "list" | "card") =>
    page.evaluate(
      ({ selector, which }) => {
        const node = document.querySelector<HTMLElement>(selector)!;
        if (which === "list") {
          const hit = node.querySelector<HTMLElement>(
            `:scope > * > [aria-busy] > ul > [data-thread-node] > [data-thread-line-hit]`,
          )!;
          const box = hit.getBoundingClientRect();
          return { x: box.left + box.width / 2, y: box.top + 40, width: box.width };
        }
        const card = node.querySelector<HTMLElement>(":scope > .thread-spool-comment")!;
        const avatar = card.querySelector<HTMLElement>(".thread-spool-avatar")!;
        const hit = card.querySelector<HTMLElement>(":scope > [data-thread-line-hit]")!;
        const box = hit.getBoundingClientRect();
        return {
          x: box.left + box.width / 2,
          y: avatar.getBoundingClientRect().bottom + 8,
          width: box.width,
        };
      },
      { selector: rootNode, which },
    );

  const listPoint = await point("list");
  expect(listPoint.width).toBeGreaterThanOrEqual(24);
  await page.mouse.click(listPoint.x, listPoint.y);
  await expect.poll(state).toBe(true);
  await page.locator(`${rootNode} button[aria-expanded]`).click();
  await expect.poll(state).toBe(false);

  const cardPoint = await point("card");
  expect(cardPoint.width).toBeGreaterThanOrEqual(24);
  await page.mouse.click(cardPoint.x, cardPoint.y);
  await expect.poll(state).toBe(true);
});

test("the card corridor loads when only a load-more row is below", async ({ page }) => {
  await page.goto(
    consumerUrl({ rootCount: 1, replyCount: 4, nestedDepth: 2, replyPreviewSize: 4, delayMs: 0 }),
  );
  const node = `${fixture} [data-thread-node="reply-1"]`;
  await expect(page.locator(`${node} [data-thread-lines]`).first()).toBeVisible();

  const nestedCount = () =>
    page.evaluate(
      (selector) => document.querySelector(selector)!.querySelectorAll("[data-thread-node]").length,
      `${node} > * > [aria-busy]`,
    );
  expect(await nestedCount()).toBe(0);

  const point = await page.evaluate((selector) => {
    const card = document.querySelector<HTMLElement>(`${selector} > .thread-spool-comment`)!;
    const avatar = card.querySelector<HTMLElement>(".thread-spool-avatar")!;
    const hit = card.querySelector<HTMLElement>(":scope > [data-thread-line-hit]")!;
    const box = hit.getBoundingClientRect();
    return { x: box.left + box.width / 2, y: avatar.getBoundingClientRect().bottom + 8 };
  }, node);
  await page.mouse.click(point.x, point.y);
  await expect.poll(nestedCount).toBeGreaterThan(0);
});

test("hovering one list's corridor lights that drawing, not the feed", async ({ page }) => {
  await page.goto(consumerUrl({ rootCount: 2, replyCount: 4, replyPreviewSize: 4, delayMs: 0 }));
  await expect(page.locator(`${fixture} [data-thread-lines]`).nth(1)).toBeVisible();

  const colours = () =>
    page.evaluate((selector) => {
      const root = document.querySelector<HTMLElement>(selector)!;
      const stem = root.querySelector<HTMLElement>(":scope > .thread-spool-comment");
      const branch = root.querySelector<HTMLElement>(
        ":scope > * > [aria-busy] > ul > [data-thread-node]",
      );
      return {
        stem: stem ? getComputedStyle(stem, "::before").borderInlineStartColor : null,
        branch: branch ? getComputedStyle(branch, "::after").borderBlockEndColor : null,
      };
    }, `${fixture} [data-thread-node="root-1"]`);
  const other = () =>
    page.evaluate((selector) => {
      const root = document.querySelector<HTMLElement>(selector)!;
      const stem = root.querySelector<HTMLElement>(":scope > .thread-spool-comment");
      const branch = root.querySelector<HTMLElement>(
        ":scope > * > [aria-busy] > ul > [data-thread-node]",
      );
      return {
        stem: stem ? getComputedStyle(stem, "::before").borderInlineStartColor : null,
        branch: branch ? getComputedStyle(branch, "::after").borderBlockEndColor : null,
      };
    }, `${fixture} [data-thread-node="root-2"]`);

  const before = await colours();
  const otherBefore = await other();
  const point = await page.evaluate((selector) => {
    const body = document.querySelector<HTMLElement>(`${selector} > * > [aria-busy]`)!;
    const hit = body.querySelector<HTMLElement>(
      `:scope > ul > [data-thread-node] > [data-thread-line-hit]`,
    )!;
    const box = hit.getBoundingClientRect();
    return { x: box.left + box.width / 2, y: box.top + 40 };
  }, `${fixture} [data-thread-node="root-1"]`);
  await page.mouse.move(point.x, point.y);
  await expect.poll(async () => (await colours()).stem).not.toBe(before.stem);
  await expect.poll(async () => (await colours()).branch).not.toBe(before.branch);
  expect((await other()).stem).toBe(otherBefore.stem);
  expect((await other()).branch).toBe(otherBefore.branch);
});

test("the avatar token drives the gutter and the branch length", async ({ page }) => {
  await page.goto(consumerUrl({ rootCount: 1, replyCount: 2, replyPreviewSize: 2, delayMs: 0 }));
  await expect(page.locator(`${fixture} [data-thread-lines]`).first()).toBeVisible();
  await page.addStyleTag({
    content: ".thread-spool-root { --_thread-spool-avatar-size: 48px; }",
  });
  await expect
    .poll(async () => {
      const nodes = await lineGeometry(page);
      const root = byId(nodes, "root-1");
      const row = root.rows.find((candidate) => candidate.kind === "reply")!;
      return Math.round(row.avatar!.left - root.card.left);
    })
    .toBeGreaterThan(50);

  const nodes = await lineGeometry(page);
  const root = byId(nodes, "root-1");
  const row = root.rows.find((candidate) => candidate.kind === "reply")!;
  // A larger avatar widens the gutter, and the branch fills it: half an avatar.
  expect(Math.abs(branchTarget(row, "ltr") - (row.rect.left + 48))).toBeLessThan(0.6);
  // The reply card starts on the content line, still one gap past the branch.
  expect(Math.abs(row.avatar!.left - root.card.left - 56)).toBeLessThan(0.6);
});

test("a right-to-left discussion mirrors the gutter and the elbows", async ({ page }) => {
  await page.goto(consumerUrl({ rootCount: 1, replyCount: 3, replyPreviewSize: 3, delayMs: 0 }));
  const scope = page.locator(fixture);
  await expect(page.locator(`${fixture} [data-thread-lines]`).first()).toBeVisible();
  await scope.evaluate((element) => element.setAttribute("dir", "rtl"));
  await expect
    .poll(() => scope.evaluate((element) => getComputedStyle(element).direction))
    .toBe("rtl");

  const nodes = await lineGeometry(page);
  const root = byId(nodes, "root-1");
  const rows = root.rows.filter((row) => row.kind === "reply");
  expect(rows.length).toBeGreaterThan(0);
  for (const row of rows) {
    expect(Math.abs(branchTarget(row, "rtl") - (row.rect.right - root.avatar.width))).toBeLessThan(
      0.6,
    );
    expect(Math.abs(branchY(row, 1) - (row.avatar!.top + row.avatar!.height / 2))).toBeLessThan(
      0.6,
    );
  }
  // The gutter is on the inline end: the reply cards' right edge is inset from
  // the root card's right edge, and the stem sits to the right of both.
  expect(root.avatar.left).toBeGreaterThan(root.card.left + root.card.width / 2);
});

test("a list past the indentation cap draws nothing", async ({ page }) => {
  await page.goto(
    consumerUrl({
      rootCount: 1,
      replyCount: 3,
      nestedDepth: 2,
      replyPreviewSize: 3,
      maxIndentationDepth: 1,
      maxReplyDepth: 2,
      delayMs: 0,
    }),
  );
  await expect(page.locator(`${fixture} [data-thread-lines]`).first()).toBeVisible();
  // Past the cap the list still exists (with its body) but draws nothing.
  const capped = await page.evaluate((selector) => {
    const body = document.querySelector<HTMLElement>(`${selector} > * > [aria-busy]`);
    const list = body?.parentElement;
    return {
      exists: Boolean(list),
      lines: list?.hasAttribute("data-thread-lines") ?? null,
    };
  }, `${fixture} [data-thread-node="reply-1"]`);
  expect(capped.exists).toBe(true);
  expect(capped.lines).toBe(false);
  const drawn = await page.evaluate(
    (selector) =>
      getComputedStyle(
        document.querySelector<HTMLElement>(`${selector} > .thread-spool-comment`)!,
        "::before",
      ).content,
    `${fixture} [data-thread-node="reply-1"]`,
  );
  expect(drawn).toBe("none");
});
