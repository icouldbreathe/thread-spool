import type { MockDiscussion } from "@thread-spool/mock-adapter";
import { buildTree } from "@thread-spool/mock-adapter";
import { buildComments, scopedId } from "./data.ts";
import { edgeCaseThreads } from "./datasets/edgeCases.ts";
import { realisticThreads } from "./datasets/realistic.ts";
import type { FixtureSeed } from "./runtime.ts";

/**
 * The discussion a fixture shows for an id. Called when the discussion is first read, so
 * a bad seed fails that request, not the creation of the fixture.
 */
export function fixtureDiscussion(
  discussionId: string,
  seed: FixtureSeed,
  createdAt: number,
): MockDiscussion {
  if (seed.dataset === "generated") {
    const comments = buildComments(discussionId, seed, createdAt);
    const deletedParent = comments.filter((item) => item.parentId === null)[2];
    const deleted =
      seed.deletedParent &&
      deletedParent &&
      comments.some((item) => item.parentId === deletedParent.id)
        ? [deletedParent.id]
        : [];
    return { comments, deleted };
  }
  // Hand-written data says which comments are deleted itself.
  const threads = seed.dataset === "edgeCases" ? edgeCaseThreads : realisticThreads;
  const prefix = seed.dataset === "edgeCases" ? "edge" : "realistic";
  const only = seed.thread;
  if (only !== undefined && !Object.hasOwn(threads, only))
    throw new Error(`Unknown thread "${only}" in the ${seed.dataset} dataset`);
  const built = buildTree(
    prefix,
    only === undefined ? threads : { [only]: threads[only] },
    createdAt,
  );
  return {
    comments: built.comments.map((comment) => ({
      ...comment,
      id: scopedId(discussionId, comment.id),
      parentId: comment.parentId === null ? null : scopedId(discussionId, comment.parentId),
    })),
    deleted: [...built.deleted].map((id) => scopedId(discussionId, id)),
  };
}
