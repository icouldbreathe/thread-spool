import type { CommentContentProps } from "../../types";

export function DefaultCommentContent({ comment, className }: CommentContentProps) {
  if (comment.body.rendered) {
    return (
      <div
        className={className}
        dangerouslySetInnerHTML={{ __html: comment.body.rendered.value }}
      />
    );
  }

  return <div className={className}>{comment.body.source.value}</div>;
}
