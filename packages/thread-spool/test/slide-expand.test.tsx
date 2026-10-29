import { useEffect, useState } from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import SlideExpand from "@/react/ui/primitives/SlideExpand";

afterEach(() => vi.useRealTimers());

describe("SlideExpand visibility lifetime", () => {
  it("blurs and makes closing content inaccessible immediately, then unmounts after 300 ms", async () => {
    vi.useFakeTimers();
    const view = (isOpen: boolean) => <SlideExpand isOpen={isOpen} unmountOnExit><input aria-label="Draft" /></SlideExpand>;
    const { rerender, container } = render(view(true));
    const input = screen.getByRole("textbox", { name: "Draft" });
    input.focus();
    expect(input).toHaveFocus();
    rerender(view(false));
    expect(input).not.toHaveFocus();
    expect(container.firstElementChild).toHaveAttribute("aria-hidden", "true");
    expect(container.firstElementChild).toHaveAttribute("inert");
    expect(screen.queryByRole("textbox", { name: "Draft" })).toBeNull();
    await act(async () => { await vi.advanceTimersByTimeAsync(299); });
    expect(input).toBeInTheDocument();
    await act(async () => { await vi.advanceTimersByTimeAsync(1); });
    expect(input).not.toBeInTheDocument();
  });

  it("cancels stale exit removal when reopened and preserves the mounted input", async () => {
    vi.useFakeTimers();
    const view = (isOpen: boolean) => <SlideExpand isOpen={isOpen} unmountOnExit><input aria-label="Draft" /></SlideExpand>;
    const { rerender, container } = render(view(true));
    const input = screen.getByRole("textbox", { name: "Draft" });
    fireEvent.change(input, { target: { value: "Keep this draft" } });
    rerender(view(false));
    await act(async () => { await vi.advanceTimersByTimeAsync(150); });
    rerender(view(true));
    await act(async () => { await vi.advanceTimersByTimeAsync(500); });
    expect(screen.getByRole("textbox", { name: "Draft" })).toBe(input);
    expect(input).toHaveValue("Keep this draft");
    expect(container.firstElementChild).toHaveAttribute("aria-hidden", "false");
    expect(container.firstElementChild).not.toHaveAttribute("inert");
  });

  it("keeps closed content mounted with its effect subscription connected when unmountOnExit is false", async () => {
    vi.useFakeTimers();
    function Subscriber() {
      const [received, setReceived] = useState(0);
      useEffect(() => {
        const receive = () => setReceived(count => count + 1);
        window.addEventListener("slide-expand-message", receive);
        return () => window.removeEventListener("slide-expand-message", receive);
      }, []);
      return <output>{received}</output>;
    }
    const view = (isOpen: boolean) => <SlideExpand isOpen={isOpen}><Subscriber /></SlideExpand>;
    const { rerender, container } = render(view(true));
    const output = container.querySelector("output");
    rerender(view(false));
    await act(async () => { await vi.advanceTimersByTimeAsync(301); });
    act(() => { window.dispatchEvent(new Event("slide-expand-message")); });
    expect(output).toBeInTheDocument();
    expect(output).toHaveTextContent("1");
    expect(container.firstElementChild).toHaveAttribute("aria-hidden", "true");
  });
});
