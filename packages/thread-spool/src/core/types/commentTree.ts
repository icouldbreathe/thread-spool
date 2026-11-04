import type { CommentView } from "./commentView";

export type CommentNode =
  | { kind: "comment"; view: CommentView; replies: ReplySlice | null }
  | {
      kind: "tombstone";
      id: string;
      parentId: string | null;
      directReplyCount: number;
      replies: ReplySlice | null;
    };

export interface ReplySlice {
  items: readonly CommentNode[];
  continuation: string | null;
}

export interface RootCommentPage {
  items: readonly CommentNode[];
  page: number;
  totalRootCount?: number;
  hasNextPage: boolean;
}
