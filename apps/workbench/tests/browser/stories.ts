import type { Page } from "@playwright/test";

export function storyUrl(
  args: Record<string, string | number | boolean | null> = {},
  independent = false,
) {
  const params = new URLSearchParams({
    id: "workbench-discussion--" + (independent ? "independent-instances" : "playground"),
    viewMode: "story",
  });
  if (Object.keys(args).length)
    params.set(
      "args",
      Object.entries(args)
        .map(([key, value]) => key + ":" + (value === null ? "!null" : value))
        .join(";"),
    );
  return "/iframe.html?" + params;
}

export function control(page: Page, name: string) {
  return page.getByRole("row").filter({ has: page.getByText(name, { exact: true }) });
}
