import { fireEvent, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { alice, bob, openDiscussion } from "./helpers/openDiscussion";

const fromAlice = { author: alice, ago: "5m", body: "From Alice" } as const;
const fromBob = { author: bob, ago: "10m", body: "From Bob" } as const;
const signedIn = { account: alice };

describe("after posting", () => {
  it("a reply to a comment whose replies are hidden opens them", async () => {
    const { comment, form, isOpen } = await openDiscussion({
      comments: { fromAlice: { ...fromAlice, replies: [fromBob] } },
      viewer: signedIn,
    });
    fireEvent.click(screen.getByRole("button", { name: "Hide 1 reply" }));
    expect(screen.getByText("From Bob")).not.toBeVisible();

    comment("From Alice").press("Reply");
    form("reply").write("Hello");
    await form("reply").submit();

    await waitFor(() => expect(isOpen("reply")).toBe(false));
    expect(screen.getByText("Hello")).toBeVisible();
    expect(screen.getByText("From Bob")).toBeVisible();

    // The reader can still hide them again.
    fireEvent.click(screen.getByRole("button", { name: "Hide 2 replies" }));
    expect(screen.getByText("Hello")).not.toBeVisible();
  });
});
