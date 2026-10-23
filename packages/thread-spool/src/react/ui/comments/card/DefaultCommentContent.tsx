import type { CommentContentProps } from "../../types";

export function DefaultCommentContent({ comment, className }: CommentContentProps) {
  return <div className={className} dangerouslySetInnerHTML={{ __html: comment.body.rendered?.value ?? comment.body.source.value }} />;
}
