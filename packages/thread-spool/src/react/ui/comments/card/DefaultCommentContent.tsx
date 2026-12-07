import type { CommentContentProps } from "../../types";
import { joinClasses } from "../../utils/classNames";
import proseStyles from "./prose.module.css";

export function DefaultCommentContent({ comment, className }: CommentContentProps) {
  if (comment.body.rendered) {
    // A host that rendered the body to nothing, as a sanitizer can, said not to show
    // the source, so a note stands in rather than a blank card.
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
