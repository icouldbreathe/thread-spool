import type { CommentContentProps } from "../../types";
import { joinClasses } from "../../utils/classNames";
import proseStyles from "./prose.module.css";

export function DefaultCommentContent({ comment, className }: CommentContentProps) {
  if (comment.body.rendered) {
    // Never falls back to the source: the host chose not to show it.
    if (!comment.body.rendered.value.trim()) {
      return (
        <div className={className}>
          <span className={proseStyles.empty}>This comment has no visible content.</span>
        </div>
      );
    }

    return (
      <div
        className={className}
        dangerouslySetInnerHTML={{ __html: comment.body.rendered.value }}
      />
    );
  }

  return (
    <div className={joinClasses(className, proseStyles.source)}>{comment.body.source.value}</div>
  );
}
