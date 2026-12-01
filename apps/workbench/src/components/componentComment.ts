import type { Comment } from "@icouldbreathe/thread-spool";
import { alice, gitlabAuthor, guest } from "../fixture/data";

// The fixture's authors, except that the component stories show Alice's initial, not her picture.
const { type, displayName, identity } = alice;
const aliceAuthor = { type, displayName, identity };
export { aliceAuthor, gitlabAuthor, guest as guestAuthor };

export const baseComment: Comment = {
  id: "component-comment",
  parentId: null,
  author: aliceAuthor,
  body: {
    source: { value: "A comment supplied by the adapter.", mimeType: "text/markdown" },
  },
  timestamps: { createdAt: "2026-01-01T00:00:00.000Z" },
};
