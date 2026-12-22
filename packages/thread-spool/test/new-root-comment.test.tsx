import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ThreadSpool } from "@/index";
import { lifecycleAdapter } from "./helpers/lifecycle";

const config = {
  allowAnonymous: true,
  sortOptions: [
    { value: "newest", label: "Newest" },
    { value: "oldest", label: "Oldest" },
    { value: "top", label: "Top" },
  ],
};

async function pickSort(value: string) {
  fireEvent.change(await screen.findByRole("combobox", { name: "Sort comments" }), {
    target: { value },
  });
}

async function postRoot() {
  const form = within(await screen.findByRole("form", { name: "Comment form" }));
  fireEvent.change(form.getByRole("textbox", { name: "Comment text" }), {
    target: { value: "A new comment" },
  });
  fireEvent.change(form.getByRole("textbox", { name: "Name" }), { target: { value: "Guest" } });
  fireEvent.submit(form.getByRole("button", { name: "Post" }).closest("form")!);
}

describe("posting a root comment", () => {
  it.each([
    ["oldest", "oldest"],
    ["top", "top"],
  ])("returns a reader on %s, page two, to newest, page one", async (value, label) => {
    const adapter = lifecycleAdapter();
    render(<ThreadSpool adapter={adapter} discussionId="A" config={config} />);
    await pickSort(value);
    await screen.findByText(`A ${label} 1`);
    fireEvent.click(screen.getByRole("button", { name: "2" }));
    await screen.findByText(`A ${label} 2`);

    await postRoot();

    await screen.findByText("A newest 1");
    expect(screen.getByRole("combobox", { name: "Sort comments" })).toHaveValue("newest");
    expect(screen.getByRole("button", { name: "1" })).toHaveAttribute("aria-current", "page");
    expect(adapter.create).toHaveBeenCalledOnce();
  });

  it("returns a reader on newest, page two, to page one", async () => {
    render(<ThreadSpool adapter={lifecycleAdapter()} discussionId="A" config={config} />);
    await screen.findByText("A newest 1");
    fireEvent.click(screen.getByRole("button", { name: "2" }));
    await screen.findByText("A newest 2");

    await postRoot();

    await screen.findByText("A newest 1");
    expect(screen.getByRole("button", { name: "1" })).toHaveAttribute("aria-current", "page");
  });

  it("leaves a reader's sort and page alone when they post a reply", async () => {
    render(<ThreadSpool adapter={lifecycleAdapter()} discussionId="A" config={config} />);
    await pickSort("oldest");
    await screen.findByText("A oldest 1");
    fireEvent.click(screen.getByRole("button", { name: "2" }));
    await screen.findByText("A oldest 2");

    fireEvent.click((await screen.findAllByRole("button", { name: "Reply" }))[0]);

    const form = within(await screen.findByRole("form", { name: "Reply form" }));
    fireEvent.change(form.getByRole("textbox", { name: "Reply" }), { target: { value: "Hi" } });
    fireEvent.change(form.getByRole("textbox", { name: "Name" }), { target: { value: "Guest" } });
    fireEvent.submit(screen.getByRole("form", { name: "Reply form" }));
    await waitFor(() => expect(screen.queryByRole("form", { name: "Reply form" })).toBeNull());

    expect(screen.getByRole("combobox", { name: "Sort comments" })).toHaveValue("oldest");
    expect(screen.getByRole("button", { name: "2" })).toHaveAttribute("aria-current", "page");
  });
});
