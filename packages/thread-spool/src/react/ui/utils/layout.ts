import type { PrivateStyle } from "./motion";

// One source for SVG coordinates, avatar props and CSS layout dimensions.
export const COMMENT_LAYOUT = {
  AVATAR_SIZE: 32,
  GAP: 8,
  THREAD_GAP: 16,
  REPLY_SPACE: 16,
  RADIUS: 12,
  STROKE: 2,
  HIT_STROKE: 16,
  SEAM: 1,
  COLLAPSED_HEIGHT: 24,
  get CONTENT_INDENT() {
    return this.AVATAR_SIZE + this.GAP;
  },
  get LINE_POSITION() {
    return this.AVATAR_SIZE / 2;
  },
  get LINE_OFFSET() {
    return this.LINE_POSITION - this.CONTENT_INDENT;
  },
  get BRANCH_Y() {
    return this.REPLY_SPACE + this.LINE_POSITION;
  },
  get COLLAPSED_Y() {
    return this.COLLAPSED_HEIGHT / 2;
  },
  get COLLAPSED_REACH() {
    return this.CONTENT_INDENT - this.LINE_POSITION;
  },
};

export const layoutStyle: PrivateStyle = {
  "--_thread-spool-avatar-size": `${COMMENT_LAYOUT.AVATAR_SIZE}px`,
  "--_thread-spool-avatar-gap": `${COMMENT_LAYOUT.GAP}px`,
  "--_thread-spool-content-indent": `${COMMENT_LAYOUT.CONTENT_INDENT}px`,
  "--_thread-spool-line-position": `${COMMENT_LAYOUT.LINE_POSITION}px`,
  "--_thread-spool-line-offset": `${COMMENT_LAYOUT.LINE_OFFSET}px`,
  "--_thread-spool-thread-gap": `${COMMENT_LAYOUT.THREAD_GAP}px`,
  "--_thread-spool-reply-space": `${COMMENT_LAYOUT.REPLY_SPACE}px`,
  "--_thread-spool-branch-y": `${COMMENT_LAYOUT.BRANCH_Y}px`,
  "--_thread-spool-seam": `${COMMENT_LAYOUT.SEAM}px`,
  "--_thread-spool-collapsed-height": `${COMMENT_LAYOUT.COLLAPSED_HEIGHT}px`,
};
