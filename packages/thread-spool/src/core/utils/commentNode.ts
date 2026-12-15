import type { CommentNode } from "../models/commentTree";

/** The id of a node's comment or tombstone, which sit under different keys. */
export function nodeId(node: CommentNode): string {
  return node.kind === "comment" ? node.view.comment.id : node.view.tombstone.id;
}
