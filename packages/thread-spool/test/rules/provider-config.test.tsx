import { describe, it, expect, vi } from "vitest";
import { render } from "@testing-library/react";
import { lifecycleAdapter } from "../helpers/lifecycle";
import type { ThreadSpoolConfig } from "@/index";
import { ThreadSpoolProvider } from "@/react/ThreadSpoolProvider";

// Each value is refused, not clamped or replaced by the default.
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
          session={{ sessionKey: null, user: null }}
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
            session={{ sessionKey: null, user: null }}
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

  /** A value that the types refuse, as a host without types could give it. */
  const untyped = (config: object) => config as ThreadSpoolConfig;

  const format = { label: "Bold", syntax: "**text**" };
  const information = { title: "Rules", body: "Be kind." };
  const formatting = { title: "Formatting", formats: [format] };
  const listing = (formats: unknown) => ({ formatting: { ...formatting, formats } });

  it.each([
    ["false", false],
    ["a name", "markdown"],
    ["no section", {}],
    ["information without a title", { information: { ...information, title: "" } }],
    ["information without a body", { information: { ...information, body: "" } }],
    ["formatting without a title", { formatting: { ...formatting, title: "" } }],
    ["formatting without formats", { formatting: { title: "Formatting" } }],
    ["an empty list of formats", listing([])],
    ["a format without a label", listing([{ ...format, label: "" }])],
    ["a format without syntax", listing([{ ...format, syntax: "" }])],
  ])("rejects form help given %s", (_name, formHelp) => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() =>
      render(
        <ThreadSpoolProvider
          adapter={lifecycleAdapter()}
          session={{ sessionKey: null, user: null }}
          config={untyped({ formHelp })}
        />,
      ),
    ).toThrow("Invalid ThreadSpool configuration: formHelp");

    spy.mockRestore();
  });

  it.each([
    ["left out", undefined],
    ["null", null],
    ["information alone", { information }],
    ["formatting alone", { formatting }],
    ["both", { information, formatting }],
  ])("accepts form help that is %s", (_name, formHelp) => {
    expect(() =>
      render(
        <ThreadSpoolProvider
          adapter={lifecycleAdapter()}
          session={{ sessionKey: null, user: null }}
          config={{ formHelp }}
        />,
      ),
    ).not.toThrow();
  });

  it.each([
    ["a list", [{ label: "GitLab" }]],
    ["null", null],
    ["a bare URL for a provider", { gitlab: "/gitlab.svg" }],
    ["null for a provider", { gitlab: null }],
    ["a provider without a label", { gitlab: { iconUrl: "/gitlab.svg" } }],
    ["an empty label", { gitlab: { label: "" } }],
    ["a label that is no text", { gitlab: { label: 1 } }],
    ["an empty URL", { gitlab: { label: "GitLab", iconUrl: "" } }],
    ["a logo that is no URL", { gitlab: { label: "GitLab", iconUrl: 1 } }],
  ])("rejects identity providers given as %s", (_name, identityProviders) => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() =>
      render(
        <ThreadSpoolProvider
          adapter={lifecycleAdapter()}
          session={{ sessionKey: "test", user: null }}
          config={untyped({ identityProviders })}
        >
          <div />
        </ThreadSpoolProvider>,
      ),
    ).toThrow("Invalid ThreadSpool configuration: identityProviders");
  });

  it.each(["some", "", null, true])("rejects showing %j profiles", (profiles) => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() =>
      render(
        <ThreadSpoolProvider
          adapter={lifecycleAdapter()}
          session={{ sessionKey: "test", user: null }}
          config={untyped({ profiles })}
        >
          <div />
        </ThreadSpoolProvider>,
      ),
    ).toThrow("Invalid ThreadSpool configuration: profiles");
  });

  it.each([0, -1, 1.5, "14", null])(
    "rejects %j collapsed comment lines",
    (collapsedCommentLines) => {
      vi.spyOn(console, "error").mockImplementation(() => {});
      expect(() =>
        render(
          <ThreadSpoolProvider
            adapter={lifecycleAdapter()}
            session={{ sessionKey: "test", user: null }}
            config={untyped({ collapsedCommentLines })}
          >
            <div />
          </ThreadSpoolProvider>,
        ),
      ).toThrow("Invalid ThreadSpool configuration: collapsedCommentLines");
    },
  );
});
