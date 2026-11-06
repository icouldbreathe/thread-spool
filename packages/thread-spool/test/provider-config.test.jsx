import { describe, it, expect, vi } from "vitest";
import { render } from "@testing-library/react";
import { lifecycleAdapter } from "./helpers/lifecycle";
import { ThreadSpoolProvider } from "@/react/ThreadSpoolProvider";

// A silently clamped or undefined-resolved size would fail these boundary cases.
describe("provider read/depth configuration", () => {
  const cases = [
    ["commentsPerPage", 0],
    ["replyFetchSize", 0],
    ["replyRevealIncrement", 0],
    ...[
      "commentsPerPage",
      "replyFetchSize",
      "replyRevealIncrement",
      "replyPreviewSize",
      "maxIndentationDepth",
      "maxReplyDepth",
    ].flatMap((key) => [-1, 0.5, NaN, Infinity].map((value) => [key, value])),
  ];

  it.each(cases)("rejects invalid %s=%s", (key, value) => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() =>
      render(
        <ThreadSpoolProvider
          adapter={lifecycleAdapter()}
          session={{ sessionKey: null, viewer: null }}
          config={{ allowAnonymous: true, [key]: value }}
        />,
      ),
    ).toThrow();
    spy.mockRestore();
  });

  it("accepts zero previews/indentation/depth and unlimited structural depth", () => {
    for (const maxReplyDepth of [0, null])
      expect(() =>
        render(
          <ThreadSpoolProvider
            adapter={lifecycleAdapter()}
            session={{ sessionKey: null, viewer: null }}
            config={{
              allowAnonymous: true,
              replyPreviewSize: 0,
              maxIndentationDepth: 0,
              maxReplyDepth,
            }}
          />,
        ),
      ).not.toThrow();
  });
});
