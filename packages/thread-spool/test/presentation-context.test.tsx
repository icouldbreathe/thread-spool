import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PresentationProvider, usePresentation } from "@/react/ui/context/PresentationContext";

/**
 * Every thread node reads the presentation context, so a value that changes without a
 * presentation change re-renders the whole feed. These checks hold the provider to that.
 */
function Probe({ record }: { record: (value: unknown) => void }) {
  record(usePresentation());
  return null;
}

describe("presentation context identity", () => {
  it("keeps one value while the provider renders without overrides", () => {
    const values: unknown[] = [];
    const tree = (tick: number) => (
      <PresentationProvider>
        <Probe record={(value) => values.push(value)} />
        <span>{tick}</span>
      </PresentationProvider>
    );

    const { rerender } = render(tree(0));
    rerender(tree(1));
    rerender(tree(2));

    expect(values).toHaveLength(3);
    expect(new Set(values).size).toBe(1);
  });

  it("keeps one value while the same overrides are passed again", () => {
    const classNames = { root: "host-root" };
    const values: unknown[] = [];

    const tree = (tick: number) => (
      <PresentationProvider classNames={classNames}>
        <Probe record={(value) => values.push(value)} />
        <span>{tick}</span>
      </PresentationProvider>
    );

    const { rerender } = render(tree(0));
    rerender(tree(1));

    expect(values).toHaveLength(2);
    expect(values[1]).toBe(values[0]);
  });

  it("replaces the value when an override changes", () => {
    const values: unknown[] = [];
    const tree = (className: string) => (
      <PresentationProvider classNames={{ root: className }}>
        <Probe record={(value) => values.push(value)} />
      </PresentationProvider>
    );

    const { rerender } = render(tree("first"));
    rerender(tree("second"));

    expect(values[1]).not.toBe(values[0]);
  });
});
