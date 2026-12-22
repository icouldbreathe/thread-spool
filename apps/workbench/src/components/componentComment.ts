import type { Comment } from "@icouldbreathe/thread-spool";
import { mira, ravi } from "../fixture/datasets/realistic";
import { owner } from "../fixture/datasets/people";

// Props-only stories use the realistic dataset's people. An edge-case story takes its values from
// the edge-case dataset and says so.
export { owner as aliceAuthor, mira as guestAuthor, ravi as gitlabAuthor };

export const baseComment: Comment = {
  id: "component-comment",
  parentId: null,
  author: owner,
  body: {
    source: {
      value:
        "Thanks for reading, everyone. If your camera is misbehaving, tell me which Pi and camera module you use and I will try to help.",
      mimeType: "text/markdown",
    },
  },
  timestamps: { createdAt: "2026-01-01T00:00:00.000Z" },
};
