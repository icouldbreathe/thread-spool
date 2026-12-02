import type { Page } from "@playwright/test";

export function control(page: Page, name: string) {
  return page.getByRole("row").filter({ has: page.getByText(name, { exact: true }) });
}

/** A story's entry in the manager sidebar, which Storybook 11 draws as a tree-grid row. */
export function sidebarEntry(page: Page, id: string) {
  return page.locator(`[role="row"][data-item-id="${id}"]`);
}
