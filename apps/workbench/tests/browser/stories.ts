import type { Page } from "@playwright/test";

/** Storybook reads a bare `true` as a string; booleans are `!true` and `!false`. */
function urlValue(value: string | number | boolean) {
  return typeof value === "boolean" ? "!" + value : value;
}

export function storyUrl(
  args: Record<string, string | number | boolean | null> = {},
  independent = false,
) {
  const params = new URLSearchParams({
    id: "pages--" + (independent ? "independent-instances" : "playground"),
    viewMode: "story",
  });
  if (Object.keys(args).length)
    params.set(
      "args",
      Object.entries(args)
        .map(([key, value]) => key + ":" + (value === null ? "!null" : urlValue(value)))
        .join(";"),
    );
  return "/iframe.html?" + params;
}

export function control(page: Page, name: string) {
  return page.getByRole("row").filter({ has: page.getByText(name, { exact: true }) });
}

/** A story's entry in the manager sidebar, which Storybook 11 draws as a tree-grid row. */
export function sidebarEntry(page: Page, id: string) {
  return page.locator(`[role="row"][data-item-id="${id}"]`);
}
