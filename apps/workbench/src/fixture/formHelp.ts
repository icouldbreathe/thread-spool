import type { FormHelp } from "@icouldbreathe/thread-spool";

/** Basic Markdown, as a host with a CommonMark renderer might list it. */
const formatting = {
  title: "Formatting",
  formats: [
    { label: "Bold", syntax: "**text**" },
    { label: "Italic", syntax: "_text_" },
    { label: "Link", syntax: "[text](https://…)" },
    { label: "Code", syntax: "`code`" },
    { label: "Quote", syntax: "> text" },
    { label: "List", syntax: "- item" },
  ],
};

const rules = {
  title: "Discussion rules",
  body: "Be kind.\nStay on topic.\nWarn before a spoiler.",
};

/** What hosts might put in the forms' help: syntax, rules or both. */
export const formHelpSamples = {
  formatting: { formatting },
  rules: { information: rules },
  both: { information: rules, formatting },
} satisfies Record<string, FormHelp>;

/** More than the help's height holds, so it scrolls. */
export const longFormHelp = {
  information: {
    title: "Community guidelines",
    body: [
      "Be kind. Argue with the idea, not the person.",
      "Stay on topic. Start a new discussion for a new subject.",
      "Search before you ask, as someone may have answered already.",
      "Quote the part you answer when a thread grows long.",
      "Warn before a spoiler, and say what it spoils.",
      "Share code as text, not as a screenshot.",
      "Credit the source of anything you did not write.",
      "No advertising, and no links that exist to sell something.",
      "Keep private details private, yours and other people's.",
      "Report a comment that breaks these rules instead of replying to it.",
    ].join("\n\n"),
  },
  formatting,
} satisfies FormHelp;
