import { render } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { ThreadSpool } from "@/index";
import { lifecycleAdapter } from "../helpers/lifecycle";

it.each([
  ["no options", []],
  ["no newest", [{ value: "oldest", label: "Oldest" }]],
  ["a missing label", [{ value: "newest", label: "" }]],
  [
    "a repeated value",
    [
      { value: "newest", label: "Newest" },
      { value: "newest", label: "Latest" },
    ],
  ],
])("sort options with %s are rejected", (_name, sortOptions) => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  expect(() =>
    render(
      <ThreadSpool adapter={lifecycleAdapter()} discussionId="bad" config={{ sortOptions }} />,
    ),
  ).toThrow("Invalid ThreadSpool configuration: sortOptions");
});
