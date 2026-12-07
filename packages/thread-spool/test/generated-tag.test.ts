import { describe, expect, it } from "vitest";
import { ADJECTIVES, ANIMALS, generatedTag } from "@/react/ui/comments/card/generatedTag";

describe("generated account tag", () => {
  it.each([
    ["adjectives", ADJECTIVES],
    ["animals", ANIMALS],
  ])("draws on 64 different short %s", (_name, words) => {
    expect(new Set(words).size).toBe(64);
    expect(words).toHaveLength(64);
    for (const word of words) expect(word).toMatch(/^[a-z]{3,5}$/);
  });

  // Pinned: a change here renames people.
  it.each([
    ["account-7", "#dandy-cat"],
    ["d290f1ee-6c54-4b01-90e6-d701748f0851", "#keen-elk"],
    ["ünï-😀", "#crisp-cub"],
  ])("keeps the tag of %s", (id, tag) => {
    expect(generatedTag(id)).toBe(tag);
  });

  it("gives accounts that differ by one character different tags", () => {
    const tags = Array.from({ length: 100 }, (_, index) => generatedTag(`account-${index}`));

    // 4,096 pairs: a hundred accounts rarely share more than a couple.
    expect(new Set(tags).size).toBeGreaterThan(95);
  });
});
