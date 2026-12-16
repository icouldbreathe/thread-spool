import { longUrl } from "../data.ts";
import { thread, type ThreadSpec } from "@thread-spool/mock-adapter";
import { guestNamed, owner as alice, signedIn } from "./people.ts";

// One root for each case, newest first in the order below. Every body says what it tests.
const casey = signedIn("github", "casey-r", "Casey Rivers", {
  profileUrl: "https://github.com/casey-r",
});
const jordanOnGithub = signedIn("github", "jordan-github", "Jordan Lee", { handle: "jordan-lee" });
const jordanOnGitlab = signedIn("gitlab", "jordan-gitlab", "Jordan Lee", { handle: "jordan-lee" });
const unlabelled = signedIn("example-sso", "dana-o", "Dana Okoye");
const plain = guestNamed("Pat Guest");
const reader = signedIn("email", "reader-1", "Reader One");

/** Exactly as long as the default comment length limit, which is 2000 characters. */
export const limitLength = 2000;
const intro = "Edge case: a comment exactly at the default length limit of 2000 characters. ";
export const atLimit = (intro + "The quick brown fox jumps over the lazy dog. ".repeat(50))
  .slice(0, limitLength - 1)
  .concat(".");

export const longName =
  "Supercalifragilisticexpialidocious_Pneumonoultramicroscopicsilicovolcanoconiosis_Hippopotomonstrosesquippedaliophobia";

/** The reply count of the thread that pages. */
export const pagedReplyCount = 20;
/** The levels below the root of the deep thread. */
export const deepLevels = 6;

function deepReplies(level = 1): ThreadSpec[] {
  if (level > deepLevels) return [];
  return [
    thread({
      author: level % 2 ? casey : reader,
      ago: `${600 - level * 10}m`,
      body: `Edge case: nesting level ${level} of ${deepLevels}.`,
      replies: deepReplies(level + 1),
    }),
  ];
}

export const edgeCaseThreads: Readonly<Record<string, ThreadSpec>> = {
  // Time.
  "time-future": thread({
    author: plain,
    ago: "-3m",
    body: "Edge case: posted three minutes in the future, as with clock skew.",
  }),
  "time-now": thread({
    author: plain,
    ago: "0s",
    body: "Edge case: posted just now.",
  }),

  // Names.
  "name-long": thread({
    author: signedIn("github", "unbroken", longName),
    ago: "10m",
    body: "Edge case: a long display name with no break opportunities.",
  }),
  "name-guest-twin": thread({
    author: casey,
    ago: "12m",
    body: "Edge case: a signed-in user and a guest with the same display name. The reply is the guest.",
    replies: [
      thread({
        author: guestNamed("Casey Rivers"),
        ago: "11m",
        body: "Edge case: a guest named like the signed-in user above.",
      }),
    ],
  }),
  "name-provider-twin": thread({
    author: jordanOnGithub,
    ago: "14m",
    body: "Edge case: the same display name and handle on two providers. This one is github.",
    replies: [
      thread({
        author: jordanOnGitlab,
        ago: "13m",
        body: "Edge case: the same display name and handle, on gitlab.",
      }),
    ],
  }),
  "name-unlabelled-provider": thread({
    author: unlabelled,
    ago: "16m",
    body: "Edge case: a provider with no label or icon configured.",
  }),
  "name-broken-picture": thread({
    author: signedIn("github", "broken-picture", "Broken Picture", {
      avatarUrl: "https://example.com/avatars/missing-picture.png",
    }),
    ago: "18m",
    body: "Edge case: a picture URL that fails to load.",
  }),
  "name-no-picture": thread({
    author: plain,
    ago: "20m",
    body: "Edge case: an author with no picture.",
  }),

  // Text.
  "text-long-url": thread({
    author: plain,
    ago: "2h",
    body: `Edge case: a long URL with no break opportunities: [${longUrl}](${longUrl})`,
  }),
  "text-long-code": thread({
    author: plain,
    ago: "125m",
    body: `Edge case: a very long code line.\n\n\`\`\`\nconst longLine = "${"code-scrolls-within-the-comment-".repeat(12)}";\n\`\`\``,
  }),
  "text-tall-list": thread({
    author: plain,
    ago: "127m",
    body: `Edge case: a tall comment from short lines, so it collapses.\n\n${Array.from(
      { length: 24 },
      (_, index) => `- Item ${index + 1}`,
    ).join("\n")}`,
  }),
  "text-tall-code": thread({
    author: plain,
    ago: "128m",
    body: `Edge case: a tall code block, so it collapses.\n\n\`\`\`\n${Array.from(
      { length: 30 },
      (_, index) => `const line${index + 1} = ${index + 1};`,
    ).join("\n")}\n\`\`\``,
  }),
  "text-nesting": thread({
    author: plain,
    ago: "130m",
    body: "Edge case: nested lists and quotes.\n\n- Level one\n  - Level two\n    - Level three\n  - Back at two\n- Another at one\n\n1. First\n   - A bullet inside\n2. Second\n\n> Quote level one\n>\n> > Quote level two\n> >\n> > > Quote level three",
  }),
  "text-at-limit": thread({ author: plain, ago: "135m", body: atLimit }),
  "text-one-character": thread({
    author: guestNamed("Edge case: one character"),
    ago: "140m",
    body: "?",
  }),
  "text-whitespace": thread({
    author: plain,
    ago: "145m",
    body: "Edge case: whitespace-heavy paragraphs.   \n\n\n\n     An indented paragraph after three blank lines.      \n\n\n\nA last   paragraph   with    wide    gaps.\n\n\n",
  }),
  "text-emoji": thread({
    author: plain,
    ago: "150m",
    body: "Edge case: emoji. Skin tones 👍🏽 👍🏿 👋🏻, ZWJ sequences 👩🏽‍💻 👨‍👩‍👧‍👦 🏳️‍🌈 and flags 🇳🇴 🇯🇵.",
  }),
  "text-combining": thread({
    author: plain,
    ago: "155m",
    body: "Edge case: combining characters: é and ñ are one letter each, and Z͖͑a̸̴l̷̥g̶͙ơ̴ stacks marks.",
  }),
  "text-rtl": thread({
    author: plain,
    ago: "160m",
    body: "Edge case: right-to-left words inside an English sentence: the Arabic word مرحبا and the Hebrew word שלום both mean hello, and then the sentence ends in English.",
  }),
  "text-literal-markup": thread({
    author: plain,
    ago: "165m",
    body: {
      source:
        "Edge case: plain text with <script>alert(1)</script> and <b>bold</b> that stay literal.",
      mimeType: "text/plain",
    },
  }),
  "text-source-only": thread({
    author: plain,
    ago: "170m",
    body: {
      source:
        "Edge case: Markdown with no rendered HTML, so the source shows: **not bold**, `not code`, [not a link](https://example.com).",
      rendered: null,
    },
  }),
  "text-empty-rendered": thread({
    // The empty value breaks the model, which wants one with something in it. The card
    // notes that there is nothing to show instead of leaving a blank.
    author: guestNamed("Edge case: contract-breaking empty rendered body"),
    ago: "175m",
    body: {
      source: "Edge case: an explicitly empty rendered body, so a note shows instead.",
      rendered: "",
    },
  }),

  // Structure.
  "deleted-root": thread({
    deleted: true,
    ago: "1d",
    replies: [
      thread({
        author: casey,
        ago: "1400m",
        body: "Edge case: a reply under a deleted root.",
      }),
      thread({
        author: plain,
        ago: "1300m",
        body: "Edge case: a second reply under the deleted root.",
      }),
    ],
  }),
  "deleted-reply": thread({
    author: casey,
    ago: "2d",
    body: "Edge case: a root whose reply was deleted, and the deleted reply has a reply of its own.",
    replies: [
      thread({
        deleted: true,
        ago: "2800m",
        replies: [
          thread({
            author: plain,
            ago: "2700m",
            body: "Edge case: a reply under a deleted reply.",
          }),
        ],
      }),
    ],
  }),
  "deep-nesting": thread({
    author: casey,
    ago: "3d",
    body: `Edge case: nesting deeper than the default indentation cap of 3, down to ${deepLevels} levels below this root.`,
    replies: deepReplies(),
  }),
  "paged-replies": thread({
    author: casey,
    ago: "4d",
    body: `Edge case: a thread with ${pagedReplyCount} replies, to page through.`,
    replies: Array.from({ length: pagedReplyCount }, (_, index) =>
      thread({
        author: [plain, reader, alice][index % 3],
        ago: `${5600 - index * 10}m`,
        body: `Edge case: reply ${index + 1} of ${pagedReplyCount}.`,
      }),
    ),
  }),

  // Time.
  "time-edited": thread({
    author: casey,
    ago: "9d",
    edited: "8d",
    body: "Edge case: an edited comment.",
  }),
  "time-years-old": thread({
    author: plain,
    ago: "4y",
    body: "Edge case: posted four years ago.",
  }),
};
