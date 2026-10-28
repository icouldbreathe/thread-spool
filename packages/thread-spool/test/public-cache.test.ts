import { expect, it } from "vitest";
import * as library from "@/index";

it("exposes no public prefetch helper", () => {
  expect(library).not.toHaveProperty("prefetchThreadSpoolQueries");
});
